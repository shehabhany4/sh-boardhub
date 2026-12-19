import type { ReactNode } from 'react';
import { KanbanSquare, ShieldCheck, Users, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/components/Logo';
import { PreferenceToggles } from '@/components/PreferenceToggles';

const features = [
  { icon: KanbanSquare, key: 'kanban' },
  { icon: Users, key: 'teams' },
  { icon: Zap, key: 'realtime' },
  { icon: ShieldCheck, key: 'secure' },
] as const;

export function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden border-e border-white/5 p-12 lg:flex">
        <div className="absolute -start-32 top-1/3 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute -end-20 bottom-10 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="relative">
          <Logo size={40} />
        </div>
        <div className="relative space-y-8">
          <h2 className="text-4xl font-extrabold leading-tight text-white">
            {t('auth.taglineStart')} <span className="text-brand-gradient">{t('auth.taglineHighlight')}</span>
          </h2>
          <ul className="space-y-4">
            {features.map(({ icon: Icon, key }) => (
              <li key={key} className="flex items-center gap-3 text-slate-300">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 ring-1 ring-white/10">
                  <Icon className="h-4 w-4 text-indigo-400" />
                </span>
                {t(`auth.features.${key}`)}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-slate-500">© {new Date().getFullYear()} SH-BoardHub</p>
      </div>

      <div className="relative flex items-center justify-center px-4 py-12">
        <div className="absolute end-4 top-4">
          <PreferenceToggles />
        </div>
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}