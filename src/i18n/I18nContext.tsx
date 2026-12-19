import React, { createContext, useContext, useState } from 'react';
import { LangCode } from '../types/clinical';
import { TRANSLATIONS } from './translations';

interface I18nValue {
  lang: LangCode;
  setLang: (l: LangCode) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<LangCode>(() => {
    const saved = localStorage.getItem('jcai_lang');
    return saved === 'ta' || saved === 'hi' ? saved : 'en';
  });

  const setLang = (l: LangCode) => {
    setLangState(l);
    localStorage.setItem('jcai_lang', l);
  };

  const t = (key: string) => TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key] ?? key;

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
};

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
