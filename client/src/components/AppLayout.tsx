import { Link, Outlet } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/components/Logo';
import { Avatar } from '@/components/ui/Avatar';
import { PreferenceToggles } from '@/components/PreferenceToggles';
import { useAuthStore } from '@/store/authStore';
import { disconnectSocket } from '@/lib/socket';
import { AssistantChat } from '@/components/AssistantChat';

export function AppLayout() {
  const { t } = useTranslation();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    disconnectSocket();
    logout();
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-white/5 bg-slate-950/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <Logo />
          </Link>

          <div className="flex items-center gap-3">
            <PreferenceToggles />
            <div className="hidden items-center gap-2.5 sm:flex">
              <Avatar name={user?.name ?? '?'} />
              <div className="leading-tight">
                <p className="text-sm font-semibold text-white">{user?.name}</p>
                <p className="text-xs text-slate-500">{user?.email}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title={t('common.logout')}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-5 w-5 rtl:rotate-180" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <AssistantChat />
    </div>
  );
}