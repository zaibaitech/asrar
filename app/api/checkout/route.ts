/** POST /api/checkout — Stripe Checkout for the Name Comparison Dossier (PDF) or Asrār Plus. See src/lib/billing/checkout.ts. */
import { handleCheckout } from '@/src/lib/billing/checkout';
import { clientIp, createRateLimiter, fail } from '@/src/lib/billing/http';
import { getBillingDeps } from '@/src/lib/billing/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const allow = createRateLimiter(20, 10 * 60 * 1000);

export async function POST(req: Request) {
  if (!allow(clientIp(req))) return fail(429, 'Too many requests. Please wait a few minutes.');
  return handleCheckout(req, getBillingDeps());
}
