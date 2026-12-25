import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { TRANSLATIONS, type TranslationDictionary } from '../i18n/translations';
import type { SupportedLanguage } from '../types/app';

const STORAGE_KEY = 'pm_language_v1';

interface LanguageContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: TranslationDictionary;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function isSupportedLanguage(value: string | null): value is SupportedLanguage {
  return value === 'gu' || value === 'en' || value === 'hi';
}

function getInitialLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') {
    return 'en';
  }
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isSupportedLanguage(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage access errors in private browsing modes.
  }
  return 'en';
}

declare global {
  interface Window {
    /** Defined in index.html: adds the stylesheet for one script, once. */
    pmFonts?: (script: string) => void;
  }
}

export function LanguageProvider({ children, initialLanguage }: { children: ReactNode; initialLanguage?: SupportedLanguage }) {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => initialLanguage ?? getInitialLanguage());

  const setLanguage = (next: SupportedLanguage) => {
    setLanguageState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors.
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
    window.pmFonts?.(language);
  }, [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: TRANSLATIONS[language],
    }),
    [language]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
