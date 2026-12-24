/**
 * GET /api/billing/prices logic: the four prices as Stripe has them
 * (amount + currency), so the UI never assumes a currency. Cached in
 * memory for 10 minutes. `configured: false` (503) hides the buy buttons.
 */
import type Stripe from 'stripe';
import { PRICE_ENV, SUPABASE_ADMIN_ENV, missingEnv, priceId, type PriceKey } from './config';
import { fail, json } from './http';

export interface PublicPrice {
  amount: number;
  currency: string;
  interval: 'month' | 'year' | null;
}

export type PriceTable = Record<PriceKey, PublicPrice>;

const TTL_MS = 10 * 60 * 1000;
let cache: { at: number; prices: PriceTable } | null = null;

export function clearPriceCache() {
  cache = null;
}

export async function handlePrices(deps: { stripe: Pick<Stripe, 'prices'> | null; env?: Record<string, string | undefined>; now?: () => number }): Promise<Response> {
  const missing = missingEnv(['STRIPE_SECRET_KEY', ...Object.values(PRICE_ENV), ...SUPABASE_ADMIN_ENV], deps.env);
  if (missing.length || !deps.stripe) return fail(503, 'Payments are not configured yet', { configured: false });

  const now = deps.now ? deps.now() : Date.now();
  if (cache && now - cache.at < TTL_MS) return json({ success: true, configured: true, prices: cache.prices });

  try {
    const keys = Object.keys(PRICE_ENV) as PriceKey[];
    const entries = await Promise.all(
      keys.map(async (k) => {
        const p = await deps.stripe!.prices.retrieve(priceId(k, deps.env));
        if (!p.active || typeof p.unit_amount !== 'number') throw new Error(`price ${k} unusable`);
        const interval = p.recurring?.interval === 'month' || p.recurring?.interval === 'year' ? p.recurring.interval : null;
        return [k, { amount: p.unit_amount, currency: p.currency, interval }] as const;
      }),
    );
    const prices = Object.fromEntries(entries) as PriceTable;
    cache = { at: now, prices };
    return json({ success: true, configured: true, prices });
  } catch (e) {
    console.error('prices: stripe error', (e as Error)?.message?.slice(0, 80));
    return fail(503, 'Prices are unavailable right now', { configured: false });
  }
}
