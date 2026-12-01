import mongoose from 'mongoose';
import Board from '../models/Board.js';
import Workspace from '../models/Workspace.js';
import { ApiError } from '../utils/ApiError.js';

export const requireBoardAccess = async (req, res, next) => {
  const { boardId } = req.params;
  if (!mongoose.isValidObjectId(boardId)) throw new ApiError(400, 'Invalid board id');

  const board = await Board.findById(boardId);
  if (!board) throw new ApiError(404, 'Board not found');

  const workspace = await Workspace.findById(board.workspace);
  const member = workspace?.members.find(
    (m) => m.user.toString() === req.user._id.toString()
  );
  if (!member) throw new ApiError(403, 'You do not have access to this board');

    req.board = board;
  req.workspace = workspace;
  req.memberRole = member.role;
  next();
};