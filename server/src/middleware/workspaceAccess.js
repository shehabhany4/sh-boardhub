import mongoose from 'mongoose';
import Workspace from '../models/Workspace.js';
import { ApiError } from '../utils/ApiError.js';

// requireRole() من غير أرقام = أي عضو. requireRole('owner') = الـ owner بس.
export const requireRole = (...roles) => async (req, res, next) => {
  const { workspaceId } = req.params;

  if (!mongoose.isValidObjectId(workspaceId)) {
    throw new ApiError(400, 'Invalid workspace id');
  }

  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) throw new ApiError(404, 'Workspace not found');

  const member = workspace.members.find(
    (m) => m.user.toString() === req.user._id.toString()
  );
  if (!member) throw new ApiError(403, 'You are not a member of this workspace');

  if (roles.length && !roles.includes(member.role)) {
    throw new ApiError(403, 'You do not have permission to do this');
  }

  req.workspace = workspace;
  req.memberRole = member.role;
  next();
};