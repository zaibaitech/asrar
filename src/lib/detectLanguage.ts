/**
 * Browser / request language detection for the four UI languages.
 *
 * Used by middleware (Accept-Language + cookie + ?lang=) and by the client
 * (navigator.languages). Kept free of next/headers and DOM APIs so both the
 * edge middleware and unit tests can import it.
 *
 * SEO: callers must never turn a detection result into a 301/302. Crawlers
 * receive the URL they requested; detection only chooses UI language / cookie.
 */

export const SUPPORTED_LANGUAGES = ['en', 'fr', 'ar', 'ur'] as const;
export type DetectedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: DetectedLanguage = 'en';

export const LANGUAGE_COOKIE = 'asrar_lang';
export const LANGUAGE_STORAGE_KEY = 'preferred-language';

const SUPPORTED_SET = new Set<string>(SUPPORTED_LANGUAGES);

export function isSupportedLanguage(value: string | null | undefined): value is DetectedLanguage {
  return typeof value === 'string' && SUPPORTED_SET.has(value);
}

/** Primary subtag of a BCP 47 tag (`ar-SA` → `ar`) when it is a supported UI language. */
export function matchLanguageTag(tag: string | null | undefined): DetectedLanguage | null {
  if (!tag) return null;
  const primary = tag.trim().toLowerCase().split('-')[0];
  return isSupportedLanguage(primary) ? primary : null;
}

type RankedTag = { tag: string; q: number; index: number };

function parseQ(params: string[]): number {
  for (const param of params) {
    const eq = param.indexOf('=');
    if (eq === -1) continue;
    const key = param.slice(0, eq).trim().toLowerCase();
    if (key !== 'q') continue;
    const n = Number(param.slice(eq + 1).trim());
    if (!Number.isFinite(n)) return 0;
    return Math.min(1, Math.max(0, n));
  }
  return 1;
}

/** Parse an Accept-Language header into tags ranked by q, then original order. */
export function parseAcceptLanguage(header: string | null | undefined): RankedTag[] {
  if (!header) return [];
  const ranked: RankedTag[] = [];
  header.split(',').forEach((part, index) => {
    const [rawTag, ...params] = part.trim().split(';');
    const tag = rawTag.trim().toLowerCase();
    if (!tag) return;
    ranked.push({ tag, q: parseQ(params), index });
  });
  ranked.sort((a, b) => b.q - a.q || a.index - b.index);
  return ranked;
}

/**
 * Best supported language from an Accept-Language header.
 * Honours q-weights: `en;q=0.8,ar;q=0.9` → `ar`. Unsupported tags are skipped.
 * `*` and an empty / unmatched header fall back to English.
 */
export function detectFromAcceptLanguage(header: string | null | undefined): DetectedLanguage {
  for (const { tag, q } of parseAcceptLanguage(header)) {
    if (q <= 0) continue;
    if (tag === '*') return DEFAULT_LANGUAGE;
    const matched = matchLanguageTag(tag);
    if (matched) return matched;
  }
  return DEFAULT_LANGUAGE;
}

/**
 * Best supported language from `navigator.languages` (priority order), falling
 * back to `navigator.language` when the list is empty.
 */
export function detectFromNavigatorLanguages(
  languages: readonly string[] | null | undefined,
  fallbackLanguage?: string | null,
): DetectedLanguage {
  const list = languages && languages.length > 0 ? languages : fallbackLanguage ? [fallbackLanguage] : [];
  for (const tag of list) {
    const matched = matchLanguageTag(tag);
    if (matched) return matched;
  }
  return DEFAULT_LANGUAGE;
}

/**
 * Server-side language for the `asrar_lang` cookie:
 * `?lang=` > saved cookie > Accept-Language > English.
 * Does not inspect the URL path; locale-prefixed routes keep their own language.
 */
export function resolveRequestLanguage(input: {
  urlLang?: string | null;
  cookieLang?: string | null;
  acceptLanguage?: string | null;
}): DetectedLanguage {
  if (isSupportedLanguage(input.urlLang)) return input.urlLang;
  if (isSupportedLanguage(input.cookieLang)) return input.cookieLang;
  return detectFromAcceptLanguage(input.acceptLanguage);
}

/** Language implied by a locale-prefixed path (`/fr`, `/ar/...`, `/ur/...`). */
export function languageFromPathname(pathname: string | null | undefined): DetectedLanguage | null {
  if (!pathname) return null;
  const path = pathname.split(/[?#]/)[0] || '/';
  if (path === '/fr' || path.startsWith('/fr/')) return 'fr';
  if (path === '/ar' || path.startsWith('/ar/')) return 'ar';
  if (path === '/ur' || path.startsWith('/ur/')) return 'ur';
  return null;
}

/**
 * Client-side language:
 * locale-prefixed URL > `?lang=` > localStorage > cookie > navigator > English.
 */
export function resolveClientLanguage(input: {
  pathname?: string | null;
  search?: string | null;
  saved?: string | null;
  cookieLang?: string | null;
  navigatorLanguages?: readonly string[] | null;
  navigatorLanguage?: string | null;
}): DetectedLanguage {
  const fromPath = languageFromPathname(input.pathname);
  if (fromPath) return fromPath;

  const search = input.search ?? '';
  const query = search.startsWith('?') ? search.slice(1) : search;
  const urlLang = new URLSearchParams(query).get('lang');
  if (isSupportedLanguage(urlLang)) return urlLang;

  if (isSupportedLanguage(input.saved)) return input.saved;
  if (isSupportedLanguage(input.cookieLang)) return input.cookieLang;

  return detectFromNavigatorLanguages(input.navigatorLanguages, input.navigatorLanguage);
}

/** Read `asrar_lang` from a `document.cookie` string. */
export function readLanguageCookie(cookieHeader: string | null | undefined): DetectedLanguage | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const name = part.slice(0, eq).trim();
    if (name !== LANGUAGE_COOKIE) continue;
    const value = decodeURIComponent(part.slice(eq + 1).trim());
    return isSupportedLanguage(value) ? value : null;
  }
  return null;
}
