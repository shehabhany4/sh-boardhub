import { useAuthStore } from '@/store/authStore';

export default function DashboardPage() {
  const { user, logout } = useAuthStore();

  return (
    <div className="min-h-screen bg-slate-900 text-white p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Hello, {user?.name} 👋</h1>
        <button onClick={logout} className="text-sm text-slate-400 hover:text-white">
          Logout
        </button>
      </div>
      <p className="mt-4 text-slate-400">Workspaces will appear here.</p>
    </div>
  );
}