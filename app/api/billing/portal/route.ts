/** POST /api/billing/portal — Stripe Customer Portal for the signed-in user. See src/lib/billing/portal.ts. */
import { handlePortal } from '@/src/lib/billing/portal';
import { getBillingDeps } from '@/src/lib/billing/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  return handlePortal(req, getBillingDeps());
}
