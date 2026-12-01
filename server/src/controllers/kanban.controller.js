import List from '../models/List.js';
import Card from '../models/Card.js';
import { ApiError } from '../utils/ApiError.js';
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

// ---------- Board data (كل حاجة في طلب واحد) ----------
export const getBoardData = async (req, res) => {
  const [lists, cards] = await Promise.all([
    List.find({ board: req.board._id }).sort('position'),
    Card.find({ board: req.board._id }).sort('position').populate('assignees', 'name email'),
  ]);
  res.json({ board: req.board, lists, cards });
};

// ---------- Lists ----------
export const createList = async (req, res) => {
  const position = await calcPosition(List, null, null, { board: req.board._id });
  const list = await List.create({ title: req.body.title, board: req.board._id, position });
  emitBoardUpdate(req.board._id.toString(), 'board:updated', req.headers['x-socket-id']);
  res.status(201).json({ list });
};

export const updateList = async (req, res) => {
  const list = await List.findOneAndUpdate(
    { _id: req.params.listId, board: req.board._id },
    { title: req.body.title },
    { new: true }
  );
  if (!list) throw new ApiError(404, 'List not found');
  emitBoardUpdate(req.board._id.toString(), 'board:updated', req.headers['x-socket-id']);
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
  emitBoardUpdate(req.board._id.toString(), 'board:updated', req.headers['x-socket-id']);
  res.json({ list });
};

export const deleteList = async (req, res) => {
  const list = await List.findOneAndDelete({ _id: req.params.listId, board: req.board._id });
  if (!list) throw new ApiError(404, 'List not found');
  await Card.deleteMany({ list: list._id });
  emitBoardUpdate(req.board._id.toString(), 'board:updated', req.headers['x-socket-id']);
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
  emitBoardUpdate(req.board._id.toString(), 'board:updated', req.headers['x-socket-id']);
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
  emitBoardUpdate(req.board._id.toString(), 'board:updated', req.headers['x-socket-id']);
  res.json({ card });
};

export const moveCard = async (req, res) => {
  const { listId, prevCardId, nextCardId } = req.body;

  const targetList = await List.findOne({ _id: listId, board: req.board._id });
  if (!targetList) throw new ApiError(404, 'Target list not found');

  const position = await calcPosition(Card, prevCardId, nextCardId, { list: listId });
  const card = await Card.findOneAndUpdate(
    { _id: req.params.cardId, board: req.board._id },
    { list: listId, position },
    { new: true }
  );
  if (!card) throw new ApiError(404, 'Card not found');
  emitBoardUpdate(req.board._id.toString(), 'board:updated', req.headers['x-socket-id']);
  res.json({ card });
};

export const deleteCard = async (req, res) => {
  const card = await Card.findOneAndDelete({ _id: req.params.cardId, board: req.board._id });
  if (!card) throw new ApiError(404, 'Card not found');
  emitBoardUpdate(req.board._id.toString(), 'board:updated', req.headers['x-socket-id']);
  res.json({ message: 'Card deleted' });
};