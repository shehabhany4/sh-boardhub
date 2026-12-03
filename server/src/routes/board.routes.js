import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { requireBoardAccess } from '../middleware/boardAccess.js';
import { validate } from '../middleware/validate.js';
import {
  listSchema,
  cardSchema,
  moveCardSchema,
  moveListSchema,
} from '../validators/kanban.validator.js';
import * as k from '../controllers/kanban.controller.js';


const router = Router();
router.use(protect);

router.get('/:boardId/activity', requireBoardAccess, k.getActivity);
router.get('/:boardId', requireBoardAccess, k.getBoardData);
router.get('/:boardId/stats', requireBoardAccess, k.getStats);

// Lists
router.post('/:boardId/lists', requireBoardAccess, validate(listSchema), k.createList);
router.patch('/:boardId/lists/:listId', requireBoardAccess, validate(listSchema), k.updateList);
router.patch('/:boardId/lists/:listId/move', requireBoardAccess, validate(moveListSchema), k.moveList);
router.delete('/:boardId/lists/:listId', requireBoardAccess, k.deleteList);

// Cards
router.post('/:boardId/lists/:listId/cards', requireBoardAccess, validate(cardSchema), k.createCard);
router.patch('/:boardId/cards/:cardId', requireBoardAccess, validate(cardSchema.partial()), k.updateCard);
router.patch('/:boardId/cards/:cardId/move', requireBoardAccess, validate(moveCardSchema), k.moveCard);
router.delete('/:boardId/cards/:cardId', requireBoardAccess, k.deleteCard);

export default router;