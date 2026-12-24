/**
 * POST /api/billing/portal logic: a Stripe Customer Portal session for the
 * signed-in user's own Stripe customer (manage or cancel Asrār Plus).
 */
import type Stripe from 'stripe';
import { SUPABASE_ADMIN_ENV, baseUrl, isBillingLang, langPrefix, missingEnv, portalLocale, type BillingLang } from './config';
import { fail, json, optionalUser, readJson, type VerifyToken } from './http';
import type { BillingStore } from './store';

export interface PortalDeps {
  stripe: Pick<Stripe, 'billingPortal'> | null;
  store: BillingStore | null;
  verify: VerifyToken | null;
  env?: Record<string, string | undefined>;
}

export async function handlePortal(req: Request, deps: PortalDeps): Promise<Response> {
  const body = (await readJson(req)) ?? {};
  const lang: BillingLang = isBillingLang(body.lang) ? body.lang : 'en';

  const missing = missingEnv(['STRIPE_SECRET_KEY', ...SUPABASE_ADMIN_ENV], deps.env);
  if (missing.length || !deps.stripe || !deps.store || !deps.verify) return fail(503, 'Payments are not configured yet', { missing });

  const { user } = await optionalUser(req, deps.verify);
  if (!user) return fail(401, 'Sign in to manage your subscription');

  const customer = await deps.store.getCustomerByUser(user.id);
  if (!customer) return fail(404, 'No subscription found for this account');

  try {
    const session = await deps.stripe.billingPortal.sessions.create({
      customer: customer.stripe_customer_id,
      return_url: `${baseUrl(deps.env)}${langPrefix(lang)}/plus`,
      locale: portalLocale(lang),
    });
    return json({ success: true, url: session.url });
  } catch (e) {
    console.error('portal: stripe error', (e as { type?: string })?.type ?? 'unknown');
    return fail(502, 'The subscription page is unavailable right now');
  }
}
