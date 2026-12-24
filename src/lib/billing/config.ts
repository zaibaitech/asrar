/**
 * Billing configuration (server only). Every Stripe id comes from the
 * environment; nothing is hardcoded, so Mario can create the Stripe products
 * and prices (and choose the currency) without a code change.
 *
 * If a variable a route needs is missing, that route answers 503 and the UI
 * hides its buy buttons (see /api/billing/prices `configured`).
 */

export const PRODUCTS = ['pdf_compat', 'plus_monthly', 'plus_annual'] as const;
export type Product = (typeof PRODUCTS)[number];

export const BILLING_LANGS = ['en', 'fr', 'ar', 'ur'] as const;
export type BillingLang = (typeof BILLING_LANGS)[number];

export const ABJAD_SYSTEMS = ['Maghribi', 'Mashriqi'] as const;
export type AbjadSystemName = (typeof ABJAD_SYSTEMS)[number];

/** Marker on every Stripe object Asrār creates. Events without it belong to other Zaibaitech products and are ignored. */
export const APP_MARKER = 'asrar';

export type PriceKey = 'pdf_compat' | 'pdf_compat_plus' | 'plus_monthly' | 'plus_annual';

export const PRICE_ENV: Record<PriceKey, string> = {
  pdf_compat: 'STRIPE_PRICE_PDF_COMPAT',
  pdf_compat_plus: 'STRIPE_PRICE_PDF_COMPAT_PLUS',
  plus_monthly: 'STRIPE_PRICE_PLUS_MONTHLY',
  plus_annual: 'STRIPE_PRICE_PLUS_ANNUAL',
};

type Env = Record<string, string | undefined>;

const env = (): Env => process.env;

export function isProduct(v: unknown): v is Product {
  return typeof v === 'string' && (PRODUCTS as readonly string[]).includes(v);
}

export function isBillingLang(v: unknown): v is BillingLang {
  return typeof v === 'string' && (BILLING_LANGS as readonly string[]).includes(v);
}

export function isAbjadSystemName(v: unknown): v is AbjadSystemName {
  return typeof v === 'string' && (ABJAD_SYSTEMS as readonly string[]).includes(v);
}

/** Names of the variables in `names` that are unset or empty. */
export function missingEnv(names: string[], e: Env = env()): string[] {
  return names.filter((n) => !e[n] || !String(e[n]).trim());
}

export const SUPABASE_ADMIN_ENV = ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'];

/** Price variables a product's checkout needs (the PDF needs both its prices). */
export function priceEnvFor(product: Product): string[] {
  if (product === 'pdf_compat') return [PRICE_ENV.pdf_compat, PRICE_ENV.pdf_compat_plus];
  return [PRICE_ENV[product]];
}

export function priceId(key: PriceKey, e: Env = env()): string {
  return String(e[PRICE_ENV[key]] || '').trim();
}

/** Site origin for Checkout return URLs (no trailing slash). */
export function baseUrl(e: Env = env()): string {
  return (e.NEXT_PUBLIC_BASE_URL || 'https://www.asrar.app').trim().replace(/\/+$/, '');
}

/** URL prefix of a language: '' (en), '/fr', '/ar', '/ur'. */
export function langPrefix(lang: BillingLang): string {
  return lang === 'en' ? '' : `/${lang}`;
}

/** Stripe Checkout supports en, fr and ar; Urdu falls back to the browser's language. */
export function checkoutLocale(lang: BillingLang): 'en' | 'fr' | 'ar' | 'auto' {
  return lang === 'ur' ? 'auto' : lang;
}

/** The Customer Portal has no Arabic or Urdu. */
export function portalLocale(lang: BillingLang): 'en' | 'fr' | 'auto' {
  return lang === 'en' || lang === 'fr' ? lang : 'auto';
}
