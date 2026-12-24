/**
 * POST /api/pdf/content logic: hands the paid dossier text to the buyer's
 * browser, which then builds the PDF locally with the names it holds.
 * No names are sent here.
 *
 * Proof of purchase, one of:
 * - { sessionId }: the Checkout session id from the success URL. Checked
 *   with Stripe (paid, Asrār PDF, not refunded); the pdf_orders row is
 *   created if the webhook has not arrived yet. A download token is issued.
 * - { token }: the download token from an earlier call (24 h).
 * - { orderId } + Bearer token: a signed-in buyer's own order.
 * Refunded, unpaid, unknown or someone else's orders are refused.
 * Rate-limited per IP; orders are never listed here.
 */
import { createHash, randomBytes } from 'node:crypto';
import type Stripe from 'stripe';
import { getPaidContent } from '@/src/features/dossier/paidContent';
import { APP_MARKER, SUPABASE_ADMIN_ENV, isBillingLang, missingEnv, type BillingLang } from './config';
import { fail, json, optionalUser, readJson, type VerifyToken } from './http';
import type { BillingStore, PdfOrderRow } from './store';
import { pdfOrderFromSession } from './webhook';

export const DOWNLOAD_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

export interface PdfAccessDeps {
  stripe: Pick<Stripe, 'checkout'> | null;
  store: BillingStore | null;
  verify: VerifyToken | null;
  allow: (key: string) => boolean;
  ip: string;
  now?: () => number;
  env?: Record<string, string | undefined>;
}

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

const SESSION_ID = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;
const TOKEN = /^[A-Za-z0-9_-]{40,60}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const denied = () => fail(403, 'This order cannot be downloaded');

/** Fully refunded according to Stripe (covers a refund whose webhook has not arrived). */
function sessionRefunded(session: Stripe.Checkout.Session): boolean {
  const pi = session.payment_intent;
  if (!pi || typeof pi === 'string') return false;
  const charge = pi.latest_charge;
  return Boolean(charge && typeof charge !== 'string' && charge.refunded);
}

async function orderFromSession(deps: PdfAccessDeps, sessionId: string): Promise<PdfOrderRow | 'denied' | 'unknown'> {
  let session: Stripe.Checkout.Session;
  try {
    session = await deps.stripe!.checkout.sessions.retrieve(sessionId, { expand: ['payment_intent.latest_charge'] });
  } catch {
    return 'unknown';
  }
  if (session.metadata?.app !== APP_MARKER || session.metadata?.product !== 'pdf_compat' || session.mode !== 'payment') return 'unknown';
  if (session.payment_status !== 'paid' || sessionRefunded(session)) return 'denied';
  await deps.store!.insertPdfOrderIfAbsent(pdfOrderFromSession(session));
  return (await deps.store!.getPdfOrderBySession(sessionId)) ?? 'unknown';
}

export async function handlePdfContent(req: Request, deps: PdfAccessDeps): Promise<Response> {
  if (!deps.allow(deps.ip)) return fail(429, 'Too many requests. Please wait a few minutes.');

  const missing = missingEnv(['STRIPE_SECRET_KEY', ...SUPABASE_ADMIN_ENV], deps.env);
  if (missing.length || !deps.stripe || !deps.store || !deps.verify) return fail(503, 'Downloads are not configured yet', { missing });

  const body = await readJson(req);
  if (!body) return fail(400, 'Invalid JSON body');
  const number = Number(body.number);
  if (!Number.isInteger(number) || number < 1 || number > 9) return fail(400, 'Invalid number');

  const now = deps.now ? deps.now() : Date.now();
  let order: PdfOrderRow | null = null;
  let issueToken = false;

  if (typeof body.sessionId === 'string') {
    if (!SESSION_ID.test(body.sessionId)) return fail(404, 'Order not found');
    const r = await orderFromSession(deps, body.sessionId);
    if (r === 'unknown') return fail(404, 'Order not found');
    if (r === 'denied') return denied();
    order = r;
    issueToken = true;
  } else if (typeof body.token === 'string') {
    if (!TOKEN.test(body.token)) return fail(404, 'Order not found');
    order = await deps.store.getPdfOrderByTokenHash(hashToken(body.token));
    if (!order) return fail(404, 'Order not found');
    if (!order.download_token_expires_at || new Date(order.download_token_expires_at).getTime() <= now) return fail(410, 'This download link has expired');
  } else if (typeof body.orderId === 'string') {
    const { user } = await optionalUser(req, deps.verify);
    if (!user) return fail(401, 'Sign in to download your dossier');
    if (!UUID.test(body.orderId)) return fail(404, 'Order not found');
    order = await deps.store.getPdfOrderById(body.orderId);
    // Another user's order looks exactly like a missing one.
    if (!order || order.user_id !== user.id) return fail(404, 'Order not found');
    issueToken = true;
  } else {
    return fail(400, 'Missing proof of purchase');
  }

  if (order.status !== 'paid') return denied();

  const lang: BillingLang = isBillingLang(body.lang) ? body.lang : order.lang ?? 'en';
  let downloadToken: string | undefined;
  if (issueToken) {
    downloadToken = randomBytes(32).toString('base64url');
    await deps.store.setPdfDownloadToken(order.id, hashToken(downloadToken), new Date(now + DOWNLOAD_TOKEN_TTL_MS).toISOString());
  }

  return json({
    success: true,
    content: getPaidContent(lang, number),
    order: { id: order.id, lang: order.lang, abjadSystem: order.abjad_system },
    ...(downloadToken ? { downloadToken } : {}),
  });
}

/** GET /api/pdf/orders: the signed-in user's own orders (dates and status only). */
export async function handlePdfOrders(req: Request, deps: Pick<PdfAccessDeps, 'store' | 'verify' | 'env'>): Promise<Response> {
  if (missingEnv(SUPABASE_ADMIN_ENV, deps.env).length || !deps.store || !deps.verify) return fail(503, 'Not configured');
  const { user } = await optionalUser(req, deps.verify);
  if (!user) return fail(401, 'Sign in to see your dossiers');
  return json({ success: true, orders: await deps.store.listPdfOrders(user.id) });
}
