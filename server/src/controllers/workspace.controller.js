import Workspace from '../models/Workspace.js';
import Board from '../models/Board.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export const createWorkspace = async (req, res) => {
  const { name, description } = req.body;
  const workspace = await Workspace.create({
    name,
    description,
    members: [{ user: req.user._id, role: 'owner' }],
  });
  res.status(201).json({ workspace });
};

export const getMyWorkspaces = async (req, res) => {
  const workspaces = await Workspace.find({ 'members.user': req.user._id }).sort('-createdAt');
  res.json({ workspaces });
};

export const getWorkspace = async (req, res) => {
  const workspace = await req.workspace.populate('members.user', 'name email');
  res.json({ workspace, role: req.memberRole });
};

export const updateWorkspace = async (req, res) => {
  const { name, description } = req.body;
  if (name !== undefined) req.workspace.name = name;
  if (description !== undefined) req.workspace.description = description;
  await req.workspace.save();
  res.json({ workspace: req.workspace });
};

export const deleteWorkspace = async (req, res) => {
  await Board.deleteMany({ workspace: req.workspace._id });
  await req.workspace.deleteOne();
  res.json({ message: 'Workspace deleted' });
};

export const addMember = async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user) throw new ApiError(404, 'No user with this email');

  const already = req.workspace.members.some(
    (m) => m.user.toString() === user._id.toString()
  );
  if (already) throw new ApiError(409, 'User is already a member');

  req.workspace.members.push({ user: user._id, role: 'member' });
  await req.workspace.save();
  res.status(201).json({ message: 'Member added' });
};

export const removeMember = async (req, res) => {
  const { userId } = req.params;
  const target = req.workspace.members.find((m) => m.user.toString() === userId);
  if (!target) throw new ApiError(404, 'Member not found');
  if (target.role === 'owner') throw new ApiError(400, 'Cannot remove the owner');

  req.workspace.members = req.workspace.members.filter(
    (m) => m.user.toString() !== userId
  );
  await req.workspace.save();
  res.json({ message: 'Member removed' });
};