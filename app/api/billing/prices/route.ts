/** GET /api/billing/prices — prices from Stripe (amount + currency). See src/lib/billing/prices.ts. */
import { handlePrices } from '@/src/lib/billing/prices';
import { getStripe } from '@/src/lib/billing/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return handlePrices({ stripe: getStripe() });
}
