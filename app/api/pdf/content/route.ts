/** POST /api/pdf/content — paid dossier text for a verified, paid order. See src/lib/billing/pdfAccess.ts. */
import { handlePdfContent } from '@/src/lib/billing/pdfAccess';
import { clientIp, createRateLimiter } from '@/src/lib/billing/http';
import { getBillingDeps } from '@/src/lib/billing/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const allow = createRateLimiter(30, 10 * 60 * 1000);

export async function POST(req: Request) {
  return handlePdfContent(req, { ...getBillingDeps(), allow, ip: clientIp(req) });
}
