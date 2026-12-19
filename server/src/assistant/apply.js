import Workspace from '../models/Workspace.js';
import Board from '../models/Board.js';
import List from '../models/List.js';
import Card from '../models/Card.js';
import User from '../models/User.js';
import Activity from '../models/Activity.js';

const GAP = 1000;

export const applyPlan = async (user, steps) => {
  const refs = { workspace: new Map(), board: new Map(), list: new Map() };
  const results = [];

  // workspaces موجودة وأنت owner فيها (بالاسم)
  const owned = await Workspace.find({ members: { $elemMatch: { user: user._id, role: 'owner' } } });
  const findOwned = (name) => owned.find((w) => w.name.toLowerCase() === name.toLowerCase());
  const resolveWs = (key) => refs.workspace.get(key) ?? findOwned(key) ?? null;

  const log = (board, action, meta) =>
    Activity.create({ board, user: user._id, action, meta }).catch(() => {});

  for (const s of steps) {
    try {
      if (s.type === 'createWorkspace') {
        const w = await Workspace.create({
          name: s.name,
          description: s.description ?? '',
          members: [{ user: user._id, role: 'owner' }],
        });
        refs.workspace.set(s.ref, w);
        results.push({ ok: true, type: s.type, label: s.name });
      } else if (s.type === 'createBoard') {
        const w = resolveWs(s.workspace);
        if (!w) throw new Error(`Workspace "${s.workspace}" not found or you are not its owner`);
        const b = await Board.create({ title: s.title, workspace: w._id, createdBy: user._id });
        refs.board.set(s.ref, b);
        results.push({ ok: true, type: s.type, label: s.title });
      } else if (s.type === 'createList') {
        const b = refs.board.get(s.board);
        if (!b) throw new Error('Board not found in plan');
        const last = await List.findOne({ board: b._id }).sort('-position');
        const l = await List.create({ title: s.title, board: b._id, position: last ? last.position + GAP : GAP });
        refs.list.set(s.ref, { list: l, board: b });
        await log(b._id, 'list.created', { title: l.title });
        results.push({ ok: true, type: s.type, label: s.title });
      } else if (s.type === 'createCard') {
        const entry = refs.list.get(s.list);
        if (!entry) throw new Error('List not found in plan');
        const last = await Card.findOne({ list: entry.list._id }).sort('-position');
        await Card.create({
          title: s.title,
          description: s.description ?? '',
          priority: s.priority ?? 'medium',
          list: entry.list._id,
          board: entry.board._id,
          position: last ? last.position + GAP : GAP,
        });
        await log(entry.board._id, 'card.created', { title: s.title, list: entry.list.title });
        results.push({ ok: true, type: s.type, label: s.title });
      } else if (s.type === 'addMember') {
        const w = resolveWs(s.workspace);
        if (!w) throw new Error(`Workspace "${s.workspace}" not found or you are not its owner`);
        const target = await User.findOne({ email: s.email.toLowerCase() });
        if (!target) {
          results.push({ ok: false, type: s.type, label: s.email, error: 'not_registered' });
          continue;
        }
        if (w.members.some((m) => m.user.toString() === target._id.toString())) {
          results.push({ ok: true, type: s.type, label: s.email, note: 'already_member' });
          continue;
        }
        w.members.push({ user: target._id, role: 'member' });
        await w.save();
        results.push({ ok: true, type: s.type, label: s.email });
      }
    } catch (err) {
      results.push({ ok: false, type: s.type, label: s.title ?? s.name ?? s.email ?? '', error: err.message });
    }
  }
  return results;
};