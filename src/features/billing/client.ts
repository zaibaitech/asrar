'use client';

/**
 * Browser side of billing: prices, Checkout, Customer Portal, the dossier
 * content request and the "entitlements changed" signal. Requests carry
 * the Supabase access token (Authorization: Bearer) when signed in; the
 * server reads the user from that token, never from the body. No names
 * are ever sent.
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/src/lib/supabase';
import { ENTITLEMENTS_CHANGED_EVENT } from '@/src/lib/entitlements';
import { trackEvent, toLang } from '@/src/lib/analytics';
import type { DossierPaidContent } from '@/src/features/dossier/paidContent';

export type UiLang = 'en' | 'fr' | 'ar' | 'ur';
export type CheckoutProduct = 'pdf_compat' | 'plus_monthly' | 'plus_annual';

export interface PublicPrice {
  amount: number;
  currency: string;
  interval: 'month' | 'year' | null;
}
export type Prices = Record<'pdf_compat' | 'pdf_compat_plus' | 'plus_monthly' | 'plus_annual', PublicPrice>;

async function accessToken(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

async function postJson(url: string, body: unknown, withAuth = true): Promise<{ status: number; data: Record<string, unknown> }> {
  const token = withAuth ? await accessToken() : null;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  let data: Record<string, unknown> = {};
  try {
    data = await res.json();
  } catch {
    /* empty */
  }
  return { status: res.status, data };
}

let pricesPromise: Promise<Prices | null> | null = null;

/** Prices from Stripe, or null when payments are not configured (buy buttons stay hidden). */
export function loadPrices(): Promise<Prices | null> {
  if (!pricesPromise) {
    pricesPromise = fetch('/api/billing/prices')
      .then((r) => r.json())
      .then((d) => (d?.configured && d.prices ? (d.prices as Prices) : null))
      .catch(() => null);
  }
  return pricesPromise;
}

export function usePrices(): { prices: Prices | null; loading: boolean } {
  const [state, setState] = useState<{ prices: Prices | null; loading: boolean }>({ prices: null, loading: true });
  useEffect(() => {
    let alive = true;
    loadPrices().then((prices) => alive && setState({ prices, loading: false }));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

const NUMBER_LOCALE: Record<UiLang, string> = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-u-nu-latn', ur: 'ur-PK-u-nu-latn' };

/** "£9.00" / "9,00 £": formatted from Stripe's amount and currency, never a hardcoded currency. */
export function formatPrice(p: PublicPrice, lang: UiLang): string {
  const currency = p.currency.toUpperCase();
  let digits = 2;
  try {
    digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    /* unknown currency code: keep 2 */
  }
  const value = p.amount / 10 ** digits;
  try {
    return new Intl.NumberFormat(NUMBER_LOCALE[lang], { style: 'currency', currency }).format(value);
  } catch {
    return `${value.toFixed(digits)} ${currency}`;
  }
}

export type CheckoutResult = { ok: true } | { ok: false; status: number };

/** Creates a Checkout session and sends the browser to Stripe. */
export async function startCheckout(product: CheckoutProduct, lang: UiLang, abjadSystem?: 'Maghribi' | 'Mashriqi'): Promise<CheckoutResult> {
  try {
    const { status, data } = await postJson('/api/checkout', { product, lang, ...(abjadSystem ? { abjadSystem } : {}) });
    if (status !== 200 || typeof data.url !== 'string') return { ok: false, status };
    trackEvent('checkout_start', { product, lang: toLang(lang) });
    window.location.assign(data.url);
    return { ok: true };
  } catch {
    return { ok: false, status: 0 };
  }
}

export async function openPortal(lang: UiLang): Promise<CheckoutResult> {
  try {
    const { status, data } = await postJson('/api/billing/portal', { lang });
    if (status !== 200 || typeof data.url !== 'string') return { ok: false, status };
    window.location.assign(data.url);
    return { ok: true };
  } catch {
    return { ok: false, status: 0 };
  }
}

export type DossierProof = { sessionId: string } | { token: string } | { orderId: string };

export type ContentResult =
  | { ok: true; content: DossierPaidContent; downloadToken?: string; order: { id: string; lang: string | null; abjadSystem: 'Maghribi' | 'Mashriqi' | null } }
  | { ok: false; status: number };

export async function fetchDossierContent(proof: DossierProof, number: number, lang: UiLang): Promise<ContentResult> {
  try {
    const { status, data } = await postJson('/api/pdf/content', { ...proof, number, lang }, 'orderId' in proof);
    if (status !== 200 || !data.content) return { ok: false, status };
    return {
      ok: true,
      content: data.content as DossierPaidContent,
      downloadToken: typeof data.downloadToken === 'string' ? data.downloadToken : undefined,
      order: data.order as { id: string; lang: string | null; abjadSystem: 'Maghribi' | 'Mashriqi' | null },
    };
  } catch {
    return { ok: false, status: 0 };
  }
}

export interface OrderSummary {
  id: string;
  lang: string | null;
  abjad_system: string | null;
  status: 'paid' | 'refunded';
  created_at: string;
}

/** The signed-in user's own dossier orders (empty when signed out or unavailable). */
export async function listMyOrders(): Promise<OrderSummary[]> {
  const token = await accessToken();
  if (!token) return [];
  try {
    const res = await fetch('/api/pdf/orders', { headers: { authorization: `Bearer ${token}` } });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.orders) ? data.orders : [];
  } catch {
    return [];
  }
}

/** Tell useEntitlements() to refetch (after Checkout). */
export function notifyEntitlementsChanged() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(ENTITLEMENTS_CHANGED_EVENT));
}
