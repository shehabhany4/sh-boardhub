import { api } from './client';
import type { Workspace } from '@/types';

export const getWorkspacesRequest = () =>
  api.get<{ workspaces: Workspace[] }>('/workspaces').then((r) => r.data.workspaces);

export const createWorkspaceRequest = (data: { name: string; description?: string }) =>
  api.post<{ workspace: Workspace }>('/workspaces', data).then((r) => r.data.workspace);