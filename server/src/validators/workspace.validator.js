import { z } from 'zod';

export const workspaceSchema = z.object({
  name: z.string().min(2, 'Name is too short').max(60),
  description: z.string().max(300).optional(),
});

export const addMemberSchema = z.object({
  email: z.string().email('Invalid email'),
});

export const boardSchema = z.object({
  title: z.string().min(1, 'Title is required').max(80),
});