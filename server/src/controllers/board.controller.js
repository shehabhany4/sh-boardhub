import Board from '../models/Board.js';
import { ApiError } from '../utils/ApiError.js';

export const createBoard = async (req, res) => {
  const board = await Board.create({
    title: req.body.title,
    workspace: req.workspace._id,
    createdBy: req.user._id,
  });
  res.status(201).json({ board });
};

export const getBoards = async (req, res) => {
  const boards = await Board.find({ workspace: req.workspace._id }).sort('-createdAt');
  res.json({ boards });
};

export const updateBoard = async (req, res) => {
  const board = await Board.findOneAndUpdate(
    { _id: req.params.boardId, workspace: req.workspace._id },
    { title: req.body.title },
    { new: true }
  );
  if (!board) throw new ApiError(404, 'Board not found');
  res.json({ board });
};

export const deleteBoard = async (req, res) => {
  const board = await Board.findOneAndDelete({
    _id: req.params.boardId,
    workspace: req.workspace._id,
  });
  if (!board) throw new ApiError(404, 'Board not found');
  res.json({ message: 'Board deleted' });
};