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