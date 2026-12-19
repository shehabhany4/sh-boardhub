import { Languages, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUiStore } from '@/store/uiStore';

const btn =
  'flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm text-slate-400 transition hover:bg-white/10 hover:text-white';

export function PreferenceToggles() {
  const { t } = useTranslation();
  const { theme, toggleTheme, lang, setLang } = useUiStore();

  return (
    <div className="flex items-center gap-1">
      <button
        onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
        className={btn}
        title={lang === 'en' ? 'العربية' : 'English'}
      >
        <Languages className="h-4 w-4" />
        <span className="hidden sm:inline">{lang === 'en' ? 'العربية' : 'English'}</span>
      </button>
      <button
        onClick={toggleTheme}
        className={btn}
        title={theme === 'dark' ? t('common.lightMode') : t('common.darkMode')}
      >
        {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
    </div>
  );
}