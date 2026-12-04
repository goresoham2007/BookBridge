import { createContext, useContext, useState } from 'react';
import en from './en.json';
import hi from './hi.json';
import mr from './mr.json';

const DICTS = { en, hi, mr };
const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    if (typeof window === 'undefined') return 'en';
    const saved = localStorage.getItem('bb_lang');
    return DICTS[saved] ? saved : 'en';
  });

  const setLang = (next) => {
    const valid = DICTS[next] ? next : 'en';
    setLangState(valid);
    localStorage.setItem('bb_lang', valid);
    document.documentElement.lang = valid;
  };

  const t = (key) => DICTS[lang]?.[key] || DICTS.en[key] || key;

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
