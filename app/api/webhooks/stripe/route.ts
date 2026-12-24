/**
 * POST /api/webhooks/stripe — Stripe events for Asrār (Plus and PDF orders).
 * Register it in Stripe as https://www.asrar.app/api/webhooks/stripe (the
 * apex asrar.app redirects to www, and Stripe does not follow redirects).
 * See src/lib/billing/webhook.ts.
 */
import { handleStripeWebhook } from '@/src/lib/billing/webhook';
import { getBillingDeps } from '@/src/lib/billing/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const { stripe, store } = getBillingDeps();
  return handleStripeWebhook(req, { stripe, store, webhookSecret: process.env.STRIPE_WEBHOOK_SECRET });
}
