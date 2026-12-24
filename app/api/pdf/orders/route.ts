/** GET /api/pdf/orders — the signed-in user's own dossier orders. See src/lib/billing/pdfAccess.ts. */
import { handlePdfOrders } from '@/src/lib/billing/pdfAccess';
import { getBillingDeps } from '@/src/lib/billing/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return handlePdfOrders(req, getBillingDeps());
}
