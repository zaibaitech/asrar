/**
 * POST /api/checkout logic: creates a Stripe Checkout session.
 *
 * Body: { product: 'pdf_compat' | 'plus_monthly' | 'plus_annual', lang, abjadSystem? }.
 * No names: the PDF is built in the buyer's browser after payment, so the
 * server and Stripe never see who the dossier is about.
 *
 * - pdf_compat (one-off payment): guests allowed. A signed-in buyer is
 *   attached to the order, and an active Plus member gets the Plus price.
 * - plus_monthly / plus_annual (subscription): sign-in required.
 */
import type Stripe from 'stripe';
import { isActivePlus } from '../entitlements';
import {
  APP_MARKER,
  SUPABASE_ADMIN_ENV,
  baseUrl,
  checkoutLocale,
  isAbjadSystemName,
  isBillingLang,
  isProduct,
  langPrefix,
  missingEnv,
  priceEnvFor,
  priceId,
  type BillingLang,
  type Product,
} from './config';
import { fail, json, optionalUser, readJson, type AuthUser, type VerifyToken } from './http';
import type { BillingStore } from './store';

export interface CheckoutDeps {
  stripe: Pick<Stripe, 'checkout'> | null;
  store: BillingStore | null;
  verify: VerifyToken | null;
  env?: Record<string, string | undefined>;
}

export function returnUrls(product: Product, lang: BillingLang, env?: Record<string, string | undefined>) {
  const root = `${baseUrl(env)}${langPrefix(lang)}`;
  const success = product === 'pdf_compat' ? `${root}/plus/dossier` : `${root}/plus/success`;
  return {
    // {CHECKOUT_SESSION_ID} is filled in by Stripe. Nothing else is carried in the URL.
    success_url: `${success}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${root}/plus/cancel`,
  };
}

/** Pure: the Checkout parameters for a request. Exported for tests. */
export function buildCheckoutParams(args: {
  product: Product;
  lang: BillingLang;
  abjadSystem?: string;
  user: AuthUser | null;
  isPlus: boolean;
  customerId: string | null;
  env?: Record<string, string | undefined>;
}): Stripe.Checkout.SessionCreateParams {
  const { product, lang, user, isPlus, customerId, env } = args;
  const metadata: Record<string, string> = { app: APP_MARKER, product, lang };
  if (user) metadata.user_id = user.id;
  if (product === 'pdf_compat' && isAbjadSystemName(args.abjadSystem)) metadata.abjad_system = args.abjadSystem;

  const who: Partial<Stripe.Checkout.SessionCreateParams> = customerId
    ? { customer: customerId }
    : user?.email
      ? { customer_email: user.email }
      : {};

  const common: Stripe.Checkout.SessionCreateParams = {
    ...returnUrls(product, lang, env),
    locale: checkoutLocale(lang),
    metadata,
    ...(user ? { client_reference_id: user.id } : {}),
    ...who,
    // payment_method_types is left unset on purpose: dynamic payment methods
    // (cards, Apple Pay, Google Pay, ...) come from the Stripe Dashboard.
  };

  if (product === 'pdf_compat') {
    return {
      ...common,
      mode: 'payment',
      line_items: [{ price: priceId(isPlus ? 'pdf_compat_plus' : 'pdf_compat', env), quantity: 1 }],
      payment_intent_data: { metadata },
      ...(customerId ? {} : { customer_creation: 'if_required' }),
    };
  }
  return {
    ...common,
    mode: 'subscription',
    line_items: [{ price: priceId(product, env), quantity: 1 }],
    subscription_data: { metadata },
  };
}

export async function handleCheckout(req: Request, deps: CheckoutDeps): Promise<Response> {
  const body = await readJson(req);
  if (!body) return fail(400, 'Invalid JSON body');
  const { product, lang } = body;
  if (!isProduct(product)) return fail(400, 'Unknown product');
  if (!isBillingLang(lang)) return fail(400, 'Unknown language');

  const missing = missingEnv(['STRIPE_SECRET_KEY', ...priceEnvFor(product), ...SUPABASE_ADMIN_ENV], deps.env);
  if (missing.length || !deps.stripe || !deps.store || !deps.verify) {
    return fail(503, 'Payments are not configured yet', { missing });
  }

  const { user, invalid } = await optionalUser(req, deps.verify);
  if (invalid) return fail(401, 'Your session has expired. Please sign in again.');
  if (product !== 'pdf_compat' && !user) return fail(401, 'Sign in to subscribe to Asrār Plus');

  let isPlus = false;
  let customerId: string | null = null;
  if (user) {
    isPlus = isActivePlus(await deps.store.getEntitlement(user.id));
    customerId = (await deps.store.getCustomerByUser(user.id))?.stripe_customer_id ?? null;
    if (product !== 'pdf_compat' && isPlus) return fail(409, 'You already have Asrār Plus');
  }

  try {
    const session = await deps.stripe.checkout.sessions.create(
      buildCheckoutParams({ product, lang, abjadSystem: body.abjadSystem as string | undefined, user, isPlus, customerId, env: deps.env }),
    );
    if (!session.url) return fail(502, 'Checkout is unavailable right now');
    return json({ success: true, url: session.url });
  } catch (e) {
    console.error('checkout: stripe error', (e as { type?: string })?.type ?? 'unknown');
    return fail(502, 'Checkout is unavailable right now');
  }
}
