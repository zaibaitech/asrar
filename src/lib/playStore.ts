/**
 * Google Play link for Asrāriya, with campaign params so installs can be
 * attributed to a language and a page. Values are fixed enums only — never a
 * URL, a name, or any other user input.
 */
import { APP_PAGES, type AppPage, type Lang } from './analytics';

export const PLAY_STORE_APP_ID = 'com.zaibaitech.asrariya';
export const PLAY_STORE_APP_URL =
  `https://play.google.com/store/apps/details?id=${PLAY_STORE_APP_ID}` as const;

export { APP_PAGES, type AppPage } from './analytics';

export function isAppPage(value: string | undefined | null): value is AppPage {
  return !!value && (APP_PAGES as readonly string[]).includes(value);
}

const HOME_PATHS = new Set(['/', '/fr', '/ar', '/ur']);

export function normalizePath(pathname: string): string {
  const path = pathname.split(/[?#]/)[0] ?? pathname;
  return path.replace(/\/+$/, '') || '/';
}

export function isHomePath(pathname: string): boolean {
  return HOME_PATHS.has(normalizePath(pathname));
}

/** More-specific routes first so /sadaqa-of-the-day is not read as /sadaqa. */
const PATH_PAGE: readonly [RegExp, AppPage][] = [
  [/\/name-and-mother-burj(?:\/|$)/, 'burj'],
  [/\/names(?:\/|$)/, 'burj'],
  [/\/compatibility(?:\/|$)/, 'compatibility'],
  [/\/planetary-hours(?:\/|$)/, 'planetary_hours'],
  [/\/planet-of-the-day(?:\/|$)/, 'planet_of_the_day'],
  [/\/planet-transit(?:\/|$)/, 'planet_transit'],
  [/\/birth-profile(?:\/|$)/, 'birth_profile'],
  [/\/best-day-for(?:\/|$)/, 'best_day_for'],
  [/\/sadaqa-of-the-day(?:\/|$)/, 'sadaqa'],
  [/\/sadaqa(?:\/|$)/, 'sadaqa'],
  [/\/99-names-of-allah(?:\/|$)/, 'divine_names'],
  [/\/ikhtiyarat(?:\/|$)/, 'ikhtiyarat'],
  [/\/manazil(?:\/|$)/, 'manazil'],
  [/\/abjad(?:\/|$)/, 'abjad'],
  [/\/ramadan(?:\/|$)/, 'ramadan'],
];

export function appPageFromPath(pathname: string): AppPage {
  const path = normalizePath(pathname);
  if (isHomePath(path)) return 'home';
  for (const [pattern, page] of PATH_PAGE) {
    if (pattern.test(path)) return page;
  }
  return 'other';
}

/**
 * Play Store URL with UTMs on the query string (web) and the same values in
 * the `referrer` param (Play Install Referrer).
 * Example campaign: ar_burj, ur_planetary_hours, en_home.
 */
export function playStoreUrl(lang: Lang, page: AppPage): string {
  const campaign = `${lang}_${page}`;
  const referrer = `utm_source=asrar.app&utm_medium=banner&utm_campaign=${campaign}`;
  const query = new URLSearchParams({
    utm_source: 'asrar.app',
    utm_medium: 'banner',
    utm_campaign: campaign,
    referrer,
  });
  return `${PLAY_STORE_APP_URL}&${query.toString()}`;
}

export const PLAY_BADGE_SRC: Record<Lang, string> = {
  en: 'https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png',
  fr: 'https://play.google.com/intl/fr_fr/badges/static/images/badges/fr_badge_web_generic.png',
  ar: 'https://play.google.com/intl/en_us/badges/static/images/badges/ar_badge_web_generic.png',
  ur: 'https://play.google.com/intl/en_us/badges/static/images/badges/ur_badge_web_generic.png',
};

/** Guard used when a caller passes a language string that is not one of LANGS. */
export function playLang(lang: string | undefined | null): Lang {
  return lang === 'fr' || lang === 'ar' || lang === 'ur' ? lang : 'en';
}
