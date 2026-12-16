import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type AppLanguage = 'en' | 'fr';

const LANG_STORAGE_KEY = 'gbfp_module_lang_v1';
const LANG_EVENT = 'gbfp-lang-change';

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  tr: (en: string, fr: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => undefined,
  tr: (en) => en,
});

function readStoredLang(): AppLanguage {
  try {
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'fr' || stored === 'en') return stored;
    if (stored && stored !== 'en' && stored !== 'fr') {
      // Remove any stale obsolete language preference (e.g. legacy third language)
      localStorage.setItem(LANG_STORAGE_KEY, 'en');
    }
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function applyDocumentLanguage(lang: AppLanguage) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.title =
    lang === 'fr'
      ? 'Plateforme Internationale de Financement d’Entreprise'
      : 'Global Business Financing Platform';
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    metaDesc.setAttribute(
      'content',
      lang === 'fr'
        ? 'Une plateforme internationale qui met les entreprises en relation avec des solutions de financement, d’intelligence financière, de protection, de partenariat et de développement.'
        : 'An international platform connecting businesses with financing, financial intelligence, protection, partnerships and opportunities for growth.'
    );
  }
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(readStoredLang);

  const setLang = useCallback((next: AppLanguage) => {
    const safeNext: AppLanguage = next === 'fr' ? 'fr' : 'en';
    setLangState(safeNext);
    applyDocumentLanguage(safeNext);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, safeNext);
      window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: safeNext }));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    applyDocumentLanguage(lang);
  }, [lang]);

  useEffect(() => {
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<AppLanguage>).detail;
      if (detail === 'en' || detail === 'fr') {
        setLangState(detail);
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === LANG_STORAGE_KEY && (e.newValue === 'en' || e.newValue === 'fr')) {
        setLangState(e.newValue);
      }
    };
    window.addEventListener(LANG_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(LANG_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const tr = useCallback((en: string, fr: string) => (lang === 'fr' ? fr : en), [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, tr }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
