'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { translations, Language, TranslationKeys, isRtl } from '../lib/translations';
import ArabicDomTranslator from '../components/i18n/ArabicDomTranslator';
import { equivalentLocalePath, hasFrMirror, isArAppPath, isUrPath, stripArPrefix, stripFrPrefix } from '../lib/i18nRoutes';
import {
  LANGUAGE_COOKIE,
  LANGUAGE_STORAGE_KEY,
  isSupportedLanguage,
  readLanguageCookie,
  resolveClientLanguage,
} from '../lib/detectLanguage';

/** Languages with full inline/legacy copy (components that branch on en/fr). */
export type ContentLanguage = 'en' | 'fr';

interface LanguageContextType {
  /**
   * Content language for code that only knows en/fr (inline `language === 'fr'`
   * ternaries, en/fr-only props). Arabic falls back to English here.
   */
  language: ContentLanguage;
  /** The language the visitor chose for the UI: en, fr, ar or ur. Drives `t`, the toggle and dir. */
  uiLanguage: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationKeys;
  dir: 'ltr' | 'rtl';
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

/**
 * The /fr/... mirror routes are French by URL. Returns the English path for a
 * /fr URL, or null when the current URL is not a French mirror.
 */
function currentFrMirrorTarget(): string | null {
  if (typeof window === 'undefined') return null;
  const target = stripFrPrefix(window.location.pathname);
  return target !== null && hasFrMirror(target) ? target : null;
}

/**
 * Keep the address bar on the URL that matches the chosen language when the
 * page has a /fr mirror (e.g. "/" <-> "/fr"). replaceState only: no reload,
 * no navigation, the app keeps its state.
 */
/** /ar/... app mirror (not the 4 dedicated Arabic landing pages). */
function currentArMirrorTarget(): string | null {
  if (typeof window === 'undefined') return null;
  const target = stripArPrefix(window.location.pathname);
  return target !== null && isArAppPath(target) ? target : null;
}

function syncUrlWithLanguage(lang: Language) {
  if (typeof window === 'undefined') return;
  const { pathname, search, hash } = window.location;
  // Only move to a locale URL that actually exists; otherwise keep the current path
  // so auto-detect / the toggle never replaceState onto a 404 (e.g. /ur on a page
  // with no Urdu route). First-load auto-detect does not call this.
  const target = equivalentLocalePath(pathname, lang);
  if (target && target !== pathname) {
    window.history.replaceState(window.history.state, '', `${target}${search}${hash}`);
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('en');

  useEffect(() => {
    // A /fr/... URL is French regardless of the saved preference (the
    // preference itself is left untouched).
    if (currentFrMirrorTarget() !== null) {
      setLanguage('fr');
      return;
    }
    if (currentArMirrorTarget() !== null) {
      setLanguage('ar');
      return;
    }
    // The 4 dedicated /ar landing pages: their embedded tool UI is Arabic too.
    if (stripArPrefix(window.location.pathname) !== null) {
      setLanguage('ar');
      return;
    }
    // The /ur pages (app/ur/**): Urdu UI for the embedded tool.
    if (isUrPath(window.location.pathname)) {
      setLanguage('ur');
      return;
    }

    const savedRaw = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    const saved = isSupportedLanguage(savedRaw) ? savedRaw : null;
    const cookieLang = readLanguageCookie(document.cookie);
    const fallback = navigator.language || (navigator as Navigator & { userLanguage?: string }).userLanguage || 'en';
    const resolved = resolveClientLanguage({
      pathname: window.location.pathname,
      search: window.location.search,
      saved,
      cookieLang,
      navigatorLanguages: navigator.languages,
      navigatorLanguage: fallback,
    });
    setLanguage(resolved);
    if (saved) {
      // User has previously chosen a language - keep cookie in sync for metadata
      document.cookie = `${LANGUAGE_COOKIE}=${saved};path=/;max-age=31536000;samesite=lax`;
    }
    // First-time visitors: do not write localStorage (only a manual toggle does)
    // and do not change the URL. Detection only updates UI language / dir.
  }, []);

  const handleSetLanguage = (lang: Language) => {
    setLanguage(lang);
    // Save user's manual preference
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    // Sync with cookie for server-side metadata (OG tags)
    document.cookie = `${LANGUAGE_COOKIE}=${lang};path=/;max-age=31536000;samesite=lax`;
    // Toggle on a page with a French mirror: move to the matching URL.
    syncUrlWithLanguage(lang);
  };

  useEffect(() => {
    // The /ar app mirror is Arabic/RTL at document level regardless of the
    // toggle; the dedicated /ar landing pages manage lang/dir per container.
    const onArLanding = stripArPrefix(window.location.pathname) !== null && currentArMirrorTarget() === null;
    if (onArLanding) return;
    const docLang = currentArMirrorTarget() !== null ? 'ar' : language;
    document.documentElement.lang = docLang;
    document.documentElement.dir = isRtl(docLang) ? 'rtl' : 'ltr';
  }, [language]);

  const contentLanguage: ContentLanguage = language === 'fr' ? 'fr' : 'en';

  return (
    <LanguageContext.Provider
      value={{
        language: contentLanguage,
        uiLanguage: language,
        setLanguage: handleSetLanguage,
        t: translations[language] as TranslationKeys,
        dir: isRtl(language) ? 'rtl' : 'ltr',
      }}
    >
      {children}
      <ArabicDomTranslator />
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider');
  return ctx;
}
