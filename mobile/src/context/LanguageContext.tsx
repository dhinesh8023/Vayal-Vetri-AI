import React, { createContext, useContext, useState, useEffect } from 'react';
import { Lang, mobileStrings } from '../i18n/translations';
import { tokenStorage } from '../services/tokenStorage';

interface LanguageContextValue {
  lang: Lang;
  t: (typeof mobileStrings)['en'];
  setLang: (lang: Lang) => Promise<void>;
  toggleLanguage: () => Promise<void>;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    tokenStorage.getLanguage().then((saved) => setLangState(saved));
  }, []);

  const setLang = async (next: Lang) => {
    setLangState(next);
    await tokenStorage.setLanguage(next);
  };

  const toggleLanguage = async () => {
    await setLang(lang === 'en' ? 'ta' : 'en');
  };

  return (
    <LanguageContext.Provider
      value={{
        lang,
        t: mobileStrings[lang],
        setLang,
        toggleLanguage,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
