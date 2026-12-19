import { z } from 'zod';

const email = z.string().email().max(120);
const text = (n) => z.string().trim().min(1).max(n);

// الخطة: مصفوفة خطوات، كل خطوة بتشاور على اللي قبلها بـ ref نصي
export const stepSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('createWorkspace'), ref: text(30), name: text(60), description: z.string().max(300).optional() }),
  z.object({ type: z.literal('createBoard'), ref: text(30), workspace: text(60), title: text(80) }),
  z.object({ type: z.literal('createList'), ref: text(30), board: text(30), title: text(60) }),
  z.object({ type: z.literal('createCard'), list: text(30), title: text(120), description: z.string().max(2000).optional(), priority: z.enum(['low', 'medium', 'high']).optional() }),
  z.object({ type: z.literal('addMember'), workspace: text(60), email }),
]);

export const planSchema = z.object({
  reply: z.string().max(600),
  steps: z.array(stepSchema).max(40),
});

export const planRequestSchema = z.object({
  message: z.string().trim().min(1).max(2000),
});

export const applyRequestSchema = z.object({
  steps: z.array(stepSchema).min(1).max(40),
});