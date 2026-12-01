import { api } from './client';
import type { Workspace } from '@/types';

export const getWorkspacesRequest = () =>
  api.get<{ workspaces: Workspace[] }>('/workspaces').then((r) => r.data.workspaces);

export const createWorkspaceRequest = (data: { name: string; description?: string }) =>
  api.post<{ workspace: Workspace }>('/workspaces', data).then((r) => r.data.workspace);

import type { WorkspaceDetails, Board } from '@/types';

export const getWorkspaceRequest = (id: string) =>
  api
    .get<{ workspace: WorkspaceDetails; role: 'owner' | 'member' }>(`/workspaces/${id}`)
    .then((r) => r.data);

export const addMemberRequest = (id: string, email: string) =>
  api.post(`/workspaces/${id}/members`, { email }).then((r) => r.data);

export const getBoardsRequest = (id: string) =>
  api.get<{ boards: Board[] }>(`/workspaces/${id}/boards`).then((r) => r.data.boards);

export const createBoardRequest = (id: string, title: string) =>
  api.post<{ board: Board }>(`/workspaces/${id}/boards`, { title }).then((r) => r.data.board);

export const deleteBoardRequest = (workspaceId: string, boardId: string) =>
  api.delete(`/workspaces/${workspaceId}/boards/${boardId}`).then((r) => r.data);