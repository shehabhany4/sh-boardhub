import { z } from 'zod';

export const listSchema = z.object({
  title: z.string().min(1, 'Title is required').max(60),
});

export const cardSchema = z.object({
  title: z.string().min(1, 'Title is required').max(120),
  description: z.string().max(2000).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  dueDate: z.string().datetime().nullable().optional(),
  assignees: z.array(z.string().length(24)).max(20).optional(),
});

export const moveCardSchema = z.object({
  listId: z.string().length(24, 'Invalid list id'),
  prevCardId: z.string().length(24).nullable().optional(),
  nextCardId: z.string().length(24).nullable().optional(),
});

export const moveListSchema = z.object({
  prevListId: z.string().length(24).nullable().optional(),
  nextListId: z.string().length(24).nullable().optional(),
});