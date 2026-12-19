import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import ar from './locales/ar.json';
import { useUiStore, type Lang, type Theme } from '@/store/uiStore';

const apply = (theme: Theme, lang: Lang) => {
  const root = document.documentElement;
  root.classList.remove('dark', 'light');
  root.classList.add(theme);
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
};

const initial = useUiStore.getState();

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ar: { translation: ar } },
  lng: initial.lang,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

apply(initial.theme, initial.lang);

// أي تغيير في الثيم أو اللغة يتطبق فوراً
useUiStore.subscribe((s, prev) => {
  if (s.lang !== prev.lang) i18n.changeLanguage(s.lang);
  if (s.lang !== prev.lang || s.theme !== prev.theme) apply(s.theme, s.lang);
});

export default i18n;