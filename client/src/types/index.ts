export interface User {
  id: string;
  name: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}
export interface WorkspaceMember {
  user: string;
  role: 'owner' | 'member';
}

export interface Workspace {
  _id: string;
  name: string;
  description: string;
  members: WorkspaceMember[];
  createdAt: string;
}
export interface PopulatedMember {
  user: { _id: string; name: string; email: string };
  role: 'owner' | 'member';
}

export interface WorkspaceDetails extends Omit<Workspace, 'members'> {
  members: PopulatedMember[];
}

export interface Board {
  _id: string;
  title: string;
  workspace: string;
  createdBy: string;
  createdAt: string;
}

export interface List {
  _id: string;
  title: string;
  board: string;
  position: number;
}

export interface Card {
  _id: string;
  title: string;
  description: string;
  list: string;
  board: string;
  position: number;
  priority: 'low' | 'medium' | 'high';
  dueDate: string | null;
  assignees: { _id: string; name: string; email: string }[];
}
export interface Activity {
  _id: string;
  action:
    | 'list.created' | 'list.renamed' | 'list.deleted'
    | 'card.created' | 'card.updated' | 'card.moved' | 'card.deleted';
  meta: { title?: string; list?: string; from?: string; to?: string };
  user: { _id: string; name: string } | null;
  createdAt: string;
}

export interface BoardStats {
  board: { _id: string; title: string; workspace: string };
  totals: { cards: number; lists: number; overdue: number; completed: number; unassigned: number };
  byList: { id: string; title: string; count: number; done: boolean }[];
  byPriority: { low: number; medium: number; high: number };
  workload: { id: string; name: string; count: number }[];
  activity: { date: string; count: number }[];
}