import { api } from './client';

export type Step =
  | { type: 'createWorkspace'; ref: string; name: string; description?: string }
  | { type: 'createBoard'; ref: string; workspace: string; title: string }
  | { type: 'createList'; ref: string; board: string; title: string }
  | { type: 'createCard'; list: string; title: string; description?: string; priority?: 'low' | 'medium' | 'high' }
  | { type: 'addMember'; workspace: string; email: string };

export interface Plan {
  reply: string;
  steps: Step[];
}

export interface StepResult {
  ok: boolean;
  type: Step['type'];
  label: string;
  error?: string;
  note?: string;
}

export const planRequest = (message: string) =>
  api.post<Plan>('/assistant/plan', { message }).then((r) => r.data);

export const applyRequest = (steps: Step[]) =>
  api.post<{ results: StepResult[] }>('/assistant/apply', { steps }).then((r) => r.data.results);