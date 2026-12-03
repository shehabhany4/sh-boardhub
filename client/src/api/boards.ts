import { api } from './client';
import type { Board, List, Card } from '@/types';

export interface BoardData {
  board: Board;
  lists: List[];
  cards: Card[];
}

export const getBoardRequest = (id: string) =>
  api.get<BoardData>(`/boards/${id}`).then((r) => r.data);

export const createListRequest = (boardId: string, title: string) =>
  api.post<{ list: List }>(`/boards/${boardId}/lists`, { title }).then((r) => r.data.list);

export const deleteListRequest = (boardId: string, listId: string) =>
  api.delete(`/boards/${boardId}/lists/${listId}`).then((r) => r.data);

export const createCardRequest = (boardId: string, listId: string, title: string) =>
  api
    .post<{ card: Card }>(`/boards/${boardId}/lists/${listId}/cards`, { title })
    .then((r) => r.data.card);

export const deleteCardRequest = (boardId: string, cardId: string) =>
  api.delete(`/boards/${boardId}/cards/${cardId}`).then((r) => r.data);

export const moveCardRequest = (
  boardId: string,
  cardId: string,
  data: { listId: string; prevCardId: string | null; nextCardId: string | null }
) => api.patch<{ card: Card }>(`/boards/${boardId}/cards/${cardId}/move`, data).then((r) => r.data.card);

export const updateCardRequest = (
  boardId: string,
  cardId: string,
  data: Partial<{
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high';
    dueDate: string | null;
    assignees: string[];
  }>
) => api.patch<{ card: Card }>(`/boards/${boardId}/cards/${cardId}`, data).then((r) => r.data.card);

import type { Activity } from '@/types';

export const getActivityRequest = (boardId: string, before?: string) =>
  api
    .get<{ activities: Activity[]; nextCursor: string | null }>(`/boards/${boardId}/activity`, {
      params: { before, limit: 20 },
    })
    .then((r) => r.data);

    import type { BoardStats } from '@/types';

export const getStatsRequest = (boardId: string) =>
  api.get<BoardStats>(`/boards/${boardId}/stats`).then((r) => r.data);