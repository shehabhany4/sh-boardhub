import List from '../models/List.js';
import Card from '../models/Card.js';
import Activity from '../models/Activity.js';
import { ApiError } from '../utils/ApiError.js';
import { logActivity } from '../utils/logActivity.js';
import { emitBoardUpdate } from '../socket.js';

const GAP = 1000;

// بيحسب الـ position الجديد بناءً على الجيران
const calcPosition = async (Model, prevId, nextId, filter) => {
  const prev = prevId ? await Model.findOne({ _id: prevId, ...filter }) : null;
  const next = nextId ? await Model.findOne({ _id: nextId, ...filter }) : null;

  if (prev && next) return (prev.position + next.position) / 2;
  if (prev) return prev.position + GAP;
  if (next) return next.position - GAP;

  const last = await Model.findOne(filter).sort('-position');
  return last ? last.position + GAP : GAP;
};

const notify = (req) =>
  emitBoardUpdate(req.board._id.toString(), 'board:updated', req.headers['x-socket-id']);

// ---------- Board data (كل حاجة في طلب واحد) ----------
export const getBoardData = async (req, res) => {
  const [lists, cards] = await Promise.all([
    List.find({ board: req.board._id }).sort('position'),
    Card.find({ board: req.board._id }).sort('position').populate('assignees', 'name email'),
  ]);
  res.json({ board: req.board, lists, cards });
};

// ---------- Activity ----------
export const getActivity = async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 50);
  const filter = { board: req.board._id };
  if (req.query.before) filter.createdAt = { $lt: new Date(req.query.before) };

  const items = await Activity.find(filter)
    .sort('-createdAt')
    .limit(limit + 1)
    .populate('user', 'name');

  const hasMore = items.length > limit;
  if (hasMore) items.pop();

  res.json({
    activities: items,
    nextCursor: hasMore ? items[items.length - 1].createdAt : null,
  });
};

// ---------- Lists ----------
export const createList = async (req, res) => {
  const position = await calcPosition(List, null, null, { board: req.board._id });
  const list = await List.create({ title: req.body.title, board: req.board._id, position });
  await logActivity(req, 'list.created', { title: list.title });
  notify(req);
  res.status(201).json({ list });
};

export const updateList = async (req, res) => {
  const list = await List.findOneAndUpdate(
    { _id: req.params.listId, board: req.board._id },
    { title: req.body.title },
    { new: true }
  );
  if (!list) throw new ApiError(404, 'List not found');
  await logActivity(req, 'list.renamed', { title: list.title });
  notify(req);
  res.json({ list });
};

export const moveList = async (req, res) => {
  const { prevListId, nextListId } = req.body;
  const position = await calcPosition(List, prevListId, nextListId, { board: req.board._id });
  const list = await List.findOneAndUpdate(
    { _id: req.params.listId, board: req.board._id },
    { position },
    { new: true }
  );
  if (!list) throw new ApiError(404, 'List not found');
  notify(req);
  res.json({ list });
};

export const deleteList = async (req, res) => {
  const list = await List.findOneAndDelete({ _id: req.params.listId, board: req.board._id });
  if (!list) throw new ApiError(404, 'List not found');
  await Card.deleteMany({ list: list._id });
  await logActivity(req, 'list.deleted', { title: list.title });
  notify(req);
  res.json({ message: 'List deleted' });
};

// ---------- Cards ----------
export const createCard = async (req, res) => {
  const list = await List.findOne({ _id: req.params.listId, board: req.board._id });
  if (!list) throw new ApiError(404, 'List not found');

  const position = await calcPosition(Card, null, null, { list: list._id });
  const card = await Card.create({
    ...req.body,
    list: list._id,
    board: req.board._id,
    position,
  });
  await logActivity(req, 'card.created', { title: card.title, list: list.title });
  notify(req);
  res.status(201).json({ card });
};

export const updateCard = async (req, res) => {
  // نتأكد إن كل المعيّنين أعضاء في الـ workspace
  if (req.body.assignees) {
    const memberIds = req.workspace.members.map((m) => m.user.toString());
    const allValid = req.body.assignees.every((id) => memberIds.includes(id));
    if (!allValid) throw new ApiError(400, 'Assignees must be workspace members');
  }

  const card = await Card.findOneAndUpdate(
    { _id: req.params.cardId, board: req.board._id },
    req.body,
    { new: true }
  ).populate('assignees', 'name email');

  if (!card) throw new ApiError(404, 'Card not found');
  await logActivity(req, 'card.updated', { title: card.title });
  notify(req);
  res.json({ card });
};

export const moveCard = async (req, res) => {
  const { listId, prevCardId, nextCardId } = req.body;

  const targetList = await List.findOne({ _id: listId, board: req.board._id });
  if (!targetList) throw new ApiError(404, 'Target list not found');

  const before = await Card.findOne({ _id: req.params.cardId, board: req.board._id });
  if (!before) throw new ApiError(404, 'Card not found');

  const position = await calcPosition(Card, prevCardId, nextCardId, { list: listId });
  const card = await Card.findOneAndUpdate(
    { _id: req.params.cardId, board: req.board._id },
    { list: listId, position },
    { new: true }
  );

  // نسجّل بس لو العمود اتغيّر (الترتيب جوه نفس العمود مش حدث مهم)
  if (before.list.toString() !== listId) {
    const fromList = await List.findById(before.list);
    await logActivity(req, 'card.moved', {
      title: card.title,
      from: fromList?.title ?? 'Unknown',
      to: targetList.title,
    });
  }

  notify(req);
  res.json({ card });
};

export const deleteCard = async (req, res) => {
  const card = await Card.findOneAndDelete({ _id: req.params.cardId, board: req.board._id });
  if (!card) throw new ApiError(404, 'Card not found');
  await logActivity(req, 'card.deleted', { title: card.title });
  notify(req);
  res.json({ message: 'Card deleted' });
};

// الكارت "مكتمل" لو هو في عمود اسمه Done أو Completed
const DONE_RE = /^(done|completed?)$/i;

export const getStats = async (req, res) => {
  const boardId = req.board._id;

  const lists = await List.find({ board: boardId }).sort('position');
  const doneIds = lists.filter((l) => DONE_RE.test(l.title.trim())).map((l) => l._id);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  // آخر 7 أيام (بتوقيت UTC)
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 6);

  const [cardStats, activityRaw] = await Promise.all([
    // استعلام واحد بيطلع كل الإحصائيات مع بعض بـ $facet
    Card.aggregate([
      { $match: { board: boardId } },
      {
        $facet: {
          total: [{ $count: 'n' }],
          byList: [{ $group: { _id: '$list', count: { $sum: 1 } } }],
          byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
          overdue: [
            { $match: { dueDate: { $lt: startOfToday }, list: { $nin: doneIds } } },
            { $count: 'n' },
          ],
          completed: [{ $match: { list: { $in: doneIds } } }, { $count: 'n' }],
          unassigned: [{ $match: { assignees: { $size: 0 } } }, { $count: 'n' }],
          workload: [
            { $unwind: '$assignees' },
            { $group: { _id: '$assignees', count: { $sum: 1 } } },
            { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
            { $unwind: '$user' },
            { $project: { name: '$user.name', count: 1 } },
            { $sort: { count: -1 } },
          ],
        },
      },
    ]),
    Activity.aggregate([
      { $match: { board: boardId, createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const r = cardStats[0];
  const n = (arr) => arr[0]?.n ?? 0;

  const listCounts = new Map(r.byList.map((x) => [String(x._id), x.count]));
  const prio = { low: 0, medium: 0, high: 0 };
  r.byPriority.forEach((x) => (prio[x._id] = x.count));

  // نملا الأيام اللي مفيهاش نشاط بصفر
  const activityMap = new Map(activityRaw.map((x) => [x._id, x.count]));
  const activity = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(since);
    d.setUTCDate(since.getUTCDate() + i);
    const date = d.toISOString().slice(0, 10);
    return { date, count: activityMap.get(date) ?? 0 };
  });

  res.json({
    board: { _id: req.board._id, title: req.board.title, workspace: req.board.workspace },
    totals: {
      cards: n(r.total),
      lists: lists.length,
      overdue: n(r.overdue),
      completed: n(r.completed),
      unassigned: n(r.unassigned),
    },
    byList: lists.map((l) => ({
      id: l._id,
      title: l.title,
      count: listCounts.get(String(l._id)) ?? 0,
      done: doneIds.some((id) => id.equals(l._id)),
    })),
    byPriority: prio,
    workload: r.workload.map((w) => ({ id: w._id, name: w.name, count: w.count })),
    activity,
  });
};