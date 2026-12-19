import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { planRequestSchema, applyRequestSchema } from '../assistant/schema.js';
import * as c from '../controllers/assistant.controller.js';

const router = Router();
router.use(protect);

router.post('/plan', validate(planRequestSchema), c.plan);
router.post('/apply', validate(applyRequestSchema), c.apply);

export default router;