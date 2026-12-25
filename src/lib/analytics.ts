/**
 * Privacy-safe GA4 custom events (G-VTWVCR2EJN, loaded in app/layout.tsx).
 *
 * STRICT RULE: events carry only the fixed enum values below. Never names,
 * mother's names, dates of birth, locations, typed text, results or any other
 * user input. Every param is checked against EVENT_SCHEMA: unknown keys and
 * values outside the allow-list are dropped before anything is sent, so a
 * caller cannot leak user data even by mistake.
 *
 * No-ops on the server and when gtag is absent (blocked, not loaded yet).
 * The event name is also sent to Microsoft Clarity as a custom event (name
 * only, no params) so sessions can be filtered by it.
 */

export const TOOLS = [
  'burj',
  'compatibility',
  'abjad',
  'ikhtiyarat',
  'planetary_hours',
  'planet_of_the_day',
  'manazil',
  'sadaqa',
  'best_day_for',
  'birth_profile',
  'planet_transit',
  'ilm_huruf',
  'divine_names',
  'dhikr',
  'ramadan',
  // Asrār Plus — classical ʿIlm al-Ḥisāb toolkit (Phase 1).
  'greatest_name',
  'surah_for_need',
  'ghalib_wal_maghlub',
] as const;
export type Tool = (typeof TOOLS)[number];

export const LANGS = ['en', 'fr', 'ar', 'ur'] as const;
export type Lang = (typeof LANGS)[number];

export const SHARE_METHODS = ['native', 'copy_link', 'whatsapp', 'telegram', 'twitter', 'facebook', 'save_image'] as const;
export type ShareMethod = (typeof SHARE_METHODS)[number];

/** Paid products (Sprint 2). purchase_complete uses 'plus' for either Plus plan: the return page does not know which. */
export const PRODUCTS = ['pdf_compat', 'plus_monthly', 'plus_annual'] as const;
export const PURCHASES = ['pdf_compat', 'plus'] as const;

export const STORES = ['google_play'] as const;
export type Store = (typeof STORES)[number];

/** Page ids for install_app_click and the Play campaign. Same length rule as TOOLS. */
export const APP_PAGES = [...TOOLS, 'home', 'other'] as const;
export type AppPage = (typeof APP_PAGES)[number];

/** Fixed UI placements for donation_click — never a URL or free text. */
export const DONATION_LOCATIONS = ['sadaqa', 'dashboard'] as const;
export type DonationLocationParam = (typeof DONATION_LOCATIONS)[number];

/** Allowed params per event, each with its allowed values. Anything else is stripped. */
export const EVENT_SCHEMA = {
  calculation_complete: { tool: TOOLS, lang: LANGS },
  /** Sent at most once per browser, alongside the visitor's first calculation_complete. */
  first_calculation: { calculator: TOOLS, locale: LANGS },
  share_click: { tool: TOOLS, method: SHARE_METHODS },
  language_switch: { from: LANGS, to: LANGS },
  related_tool_click: { from_tool: TOOLS, to_tool: TOOLS },
  install_app_click: { store: STORES, lang: LANGS, page: APP_PAGES },
  /** External GoFundMe card. Only placement + locale enums — never the URL or typed text. */
  donation_click: { location: DONATION_LOCATIONS, locale: LANGS },
  /** A reflection card image was generated (tool + language only; never names or results). */
  share_card_created: { tool: TOOLS, lang: LANGS },
  /** A signed-in user saved a family profile (tool it was saved from + language only). */
  saved_profile_created: { tool: TOOLS, lang: LANGS },
  /** The free dossier preview was opened (language only). */
  pdf_preview_open: { lang: LANGS },
  /** A buy / subscribe button sent the visitor to Stripe Checkout (product + language only). */
  checkout_start: { product: PRODUCTS, lang: LANGS },
  /** A paid order or subscription was confirmed on the return page (product + language only). */
  purchase_complete: { product: PURCHASES, lang: LANGS },
} as const satisfies Record<string, Record<string, readonly string[]>>;

export type EventName = keyof typeof EVENT_SCHEMA;
export type EventParams<E extends EventName> = {
  [K in keyof (typeof EVENT_SCHEMA)[E]]: (typeof EVENT_SCHEMA)[E][K] extends readonly (infer V)[] ? V : never;
};

/**
 * Keep only allow-listed keys whose value is one of that key's allowed
 * values. Returns null for an unknown event name (nothing is sent).
 */
export function sanitizeEventParams(name: string, params: unknown): Record<string, string> | null {
  if (!Object.prototype.hasOwnProperty.call(EVENT_SCHEMA, name)) return null;
  const schema = EVENT_SCHEMA[name as EventName] as Record<string, readonly string[]>;
  const out: Record<string, string> = {};
  if (params && typeof params === 'object') {
    for (const [key, value] of Object.entries(params as Record<string, unknown>)) {
      if (!Object.prototype.hasOwnProperty.call(schema, key)) continue;
      if (typeof value === 'string' && schema[key].includes(value)) out[key] = value;
    }
  }
  return out;
}

type Gtag = (command: 'event', name: string, params: Record<string, string>) => void;
type Clarity = (command: 'event', name: string) => void;

/** Send a GA4 custom event (sanitized). Safe to call anywhere; never throws. */
export function trackEvent<E extends EventName>(name: E, params: EventParams<E>): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = sanitizeEventParams(name, params);
    if (!clean) return;
    const w = window as unknown as { gtag?: Gtag; clarity?: Clarity };
    if (typeof w.gtag === 'function') w.gtag('event', name, clean);
    if (typeof w.clarity === 'function') w.clarity('event', name);
  } catch {
    /* analytics must never break the page */
  }
}

/** localStorage flag: set once this browser has sent first_calculation. */
export const FIRST_CALC_KEY = 'asrar.analytics.firstCalc';

/**
 * Send `first_calculation` {calculator, locale} the first time this browser
 * completes any calculation (a cleaner "converted visitor" count than
 * calculation_complete, which fires on every result). Only fixed enums are
 * sent. Skipped while gtag is absent so the flag is not used up by a visit
 * where analytics was blocked; if localStorage is unavailable nothing is sent.
 */
export function trackFirstCalculation(calculator: Tool, locale: Lang): void {
  if (typeof window === 'undefined') return;
  try {
    const w = window as unknown as { gtag?: unknown; localStorage?: Storage };
    if (typeof w.gtag !== 'function' || !w.localStorage) return;
    if (w.localStorage.getItem(FIRST_CALC_KEY)) return;
    w.localStorage.setItem(FIRST_CALC_KEY, '1');
    trackEvent('first_calculation', { calculator, locale });
  } catch {
    /* analytics must never break the page */
  }
}

/** UI language for event params: en, fr or ar (anything else counts as en). */
export function toLang(lang: string | undefined | null): Lang {
  return lang === 'fr' || lang === 'ar' || lang === 'ur' ? lang : 'en';
}

/** Share method for the common "navigator.share, else copy to clipboard" pattern. */
export function nativeOrCopy(): ShareMethod {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function' ? 'native' : 'copy_link';
}
