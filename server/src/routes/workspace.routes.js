import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { requireRole } from '../middleware/workspaceAccess.js';
import { validate } from '../middleware/validate.js';
import {
  workspaceSchema,
  addMemberSchema,
  boardSchema,
} from '../validators/workspace.validator.js';
import * as ws from '../controllers/workspace.controller.js';
import * as board from '../controllers/board.controller.js';

const router = Router();
router.use(protect); // كل الـ routes هنا محتاجة تسجيل دخول

// Workspaces
router.post('/', validate(workspaceSchema), ws.createWorkspace);
router.get('/', ws.getMyWorkspaces);
router.get('/:workspaceId', requireRole(), ws.getWorkspace);
router.patch('/:workspaceId', requireRole('owner'), validate(workspaceSchema.partial()), ws.updateWorkspace);
router.delete('/:workspaceId', requireRole('owner'), ws.deleteWorkspace);

// Members
router.post('/:workspaceId/members', requireRole('owner'), validate(addMemberSchema), ws.addMember);
router.delete('/:workspaceId/members/:userId', requireRole('owner'), ws.removeMember);

// Boards
router.post('/:workspaceId/boards', requireRole(), validate(boardSchema), board.createBoard);
router.get('/:workspaceId/boards', requireRole(), board.getBoards);
router.patch('/:workspaceId/boards/:boardId', requireRole(), validate(boardSchema), board.updateBoard);
router.delete('/:workspaceId/boards/:boardId', requireRole('owner'), board.deleteBoard);

export default router;