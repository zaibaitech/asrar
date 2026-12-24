/**
 * POST /api/webhooks/stripe logic.
 *
 * - The signature is checked on the raw body (400 on failure).
 * - Each event id is processed once (public.stripe_webhook_events). The id
 *   is recorded after processing succeeds, so a failed attempt is retried by
 *   Stripe; every write below is idempotent, so a retry is harmless.
 * - Only objects carrying metadata.app = 'asrar' are acted on. The Stripe
 *   account also serves other Zaibaitech products, whose events are ignored.
 * - Plus is granted only to the user id Asrār itself put on the Checkout
 *   session / subscription (client_reference_id, metadata.user_id) or the
 *   stored customer mapping, never to a guessed user.
 */
import type Stripe from 'stripe';
import { APP_MARKER, SUPABASE_ADMIN_ENV, isAbjadSystemName, isBillingLang, missingEnv } from './config';
import { fail, json } from './http';
import type { BillingStore } from './store';

export interface WebhookDeps {
  stripe: Pick<Stripe, 'webhooks' | 'subscriptions'> | null;
  store: BillingStore | null;
  webhookSecret: string | undefined;
  env?: Record<string, string | undefined>;
}

type Outcome = { handled: boolean; note: string };

const isAsrar = (metadata: Stripe.Metadata | null | undefined) => metadata?.app === APP_MARKER;
const idOf = (v: string | { id: string } | null | undefined) => (typeof v === 'string' ? v : v?.id ?? null);

/** Latest period end across the subscription's items (the field lives on items since API 2025-03-31). */
export function subscriptionPeriodEnd(sub: Stripe.Subscription): string | null {
  const ends = (sub.items?.data ?? []).map((i) => i.current_period_end).filter((n): n is number => typeof n === 'number');
  const legacy = (sub as unknown as { current_period_end?: number }).current_period_end;
  if (typeof legacy === 'number') ends.push(legacy);
  return ends.length ? new Date(Math.max(...ends) * 1000).toISOString() : null;
}

export function planFromSubscription(sub: Stripe.Subscription): { plan: 'free' | 'plus'; expiresAt: string | null } {
  if (sub.status === 'active' || sub.status === 'trialing') return { plan: 'plus', expiresAt: subscriptionPeriodEnd(sub) };
  return { plan: 'free', expiresAt: null };
}

async function applySubscription(store: BillingStore, userId: string, sub: Stripe.Subscription): Promise<void> {
  const customerId = idOf(sub.customer);
  if (customerId) await store.upsertCustomer({ user_id: userId, stripe_customer_id: customerId, stripe_subscription_id: sub.id });
  const { plan, expiresAt } = planFromSubscription(sub);
  await store.setPlan(userId, plan, expiresAt);
}

/**
 * The user a subscription belongs to: metadata.user_id (set by our checkout),
 * cross-checked with the stored customer mapping. If the two disagree,
 * nothing is granted.
 */
async function userForSubscription(store: BillingStore, sub: Stripe.Subscription): Promise<string | null> {
  const customerId = idOf(sub.customer);
  const mapped = customerId ? await store.getCustomerByStripeId(customerId) : null;
  const meta = sub.metadata?.user_id || null;
  if (meta && mapped && mapped.user_id !== meta) return null;
  return meta || mapped?.user_id || null;
}

async function onCheckoutCompleted(deps: Required<Pick<WebhookDeps, 'store'>> & WebhookDeps, session: Stripe.Checkout.Session): Promise<Outcome> {
  const store = deps.store!;
  if (!isAsrar(session.metadata)) return { handled: false, note: 'not an Asrār session' };
  const product = session.metadata?.product;

  if (session.mode === 'subscription') {
    const userId = session.client_reference_id;
    if (!userId || (session.metadata?.user_id && session.metadata.user_id !== userId)) return { handled: false, note: 'no matching user' };
    const subId = idOf(session.subscription);
    if (!subId) return { handled: false, note: 'no subscription' };
    // Read the subscription itself: its current status and period end are the truth.
    const sub = await deps.stripe!.subscriptions.retrieve(subId);
    if (!isAsrar(sub.metadata)) return { handled: false, note: 'subscription without Asrār marker' };
    await applySubscription(store, userId, sub);
    return { handled: true, note: 'plus from checkout' };
  }

  if (session.mode === 'payment' && product === 'pdf_compat') {
    if (session.payment_status !== 'paid') return { handled: false, note: 'pdf not paid yet' };
    await store.insertPdfOrderIfAbsent(pdfOrderFromSession(session));
    return { handled: true, note: 'pdf order' };
  }
  return { handled: false, note: 'unknown Asrār product' };
}

/** The pdf_orders row for a paid Checkout session (no names: there are none to store). */
export function pdfOrderFromSession(session: Stripe.Checkout.Session) {
  const lang = session.metadata?.lang;
  const system = session.metadata?.abjad_system;
  const userId = session.client_reference_id || session.metadata?.user_id || null;
  return {
    stripe_checkout_session_id: session.id,
    stripe_payment_intent_id: idOf(session.payment_intent as string | { id: string } | null),
    user_id: userId,
    buyer_email: session.customer_details?.email ?? session.customer_email ?? null,
    lang: isBillingLang(lang) ? lang : null,
    abjad_system: isAbjadSystemName(system) ? system : null,
    amount_total: session.amount_total ?? null,
    currency: session.currency ?? null,
  };
}

async function onSubscriptionEvent(deps: WebhookDeps, event: Stripe.Event): Promise<Outcome> {
  const store = deps.store!;
  const sub = event.data.object as Stripe.Subscription;
  if (!isAsrar(sub.metadata)) return { handled: false, note: 'not an Asrār subscription' };
  const userId = await userForSubscription(store, sub);
  if (!userId) return { handled: false, note: 'no matching user' };

  if (event.type === 'customer.subscription.deleted') {
    // An old subscription ending must not downgrade a user who has since subscribed again.
    const current = await store.getCustomerByUser(userId);
    if (current?.stripe_subscription_id && current.stripe_subscription_id !== sub.id) return { handled: false, note: 'older subscription' };
    await store.setPlan(userId, 'free', null);
    return { handled: true, note: 'plus ended' };
  }
  // Events can arrive out of order: apply the subscription as it is now.
  const latest = await deps.stripe!.subscriptions.retrieve(sub.id);
  await applySubscription(store, userId, latest);
  return { handled: true, note: `subscription ${latest.status}` };
}

async function onChargeRefunded(deps: WebhookDeps, charge: Stripe.Charge): Promise<Outcome> {
  const pi = idOf(charge.payment_intent);
  // Only a full refund revokes the download (a partial refund is treated as a goodwill gesture).
  if (!pi || !charge.refunded) return { handled: false, note: 'partial or no payment intent' };
  // Only orders Asrār recorded are touched, so other products' refunds change nothing.
  const n = await deps.store!.markPdfRefundedByPaymentIntent(pi);
  return { handled: n > 0, note: n > 0 ? 'pdf refunded' : 'not an Asrār order' };
}

export async function processStripeEvent(deps: WebhookDeps, event: Stripe.Event): Promise<Outcome> {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      return onCheckoutCompleted(deps as Required<Pick<WebhookDeps, 'store'>> & WebhookDeps, event.data.object as Stripe.Checkout.Session);
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      return onSubscriptionEvent(deps, event);
    case 'charge.refunded':
      return onChargeRefunded(deps, event.data.object as Stripe.Charge);
    default:
      return { handled: false, note: 'event type not used' };
  }
}

export async function handleStripeWebhook(req: Request, deps: WebhookDeps): Promise<Response> {
  const missing = missingEnv(['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', ...SUPABASE_ADMIN_ENV], deps.env);
  if (missing.length || !deps.stripe || !deps.store || !deps.webhookSecret) return fail(503, 'Webhook not configured', { missing });

  const signature = req.headers.get('stripe-signature');
  if (!signature) return fail(400, 'Missing signature');
  const raw = await req.text();

  let event: Stripe.Event;
  try {
    event = deps.stripe.webhooks.constructEvent(raw, signature, deps.webhookSecret);
  } catch {
    return fail(400, 'Invalid signature');
  }

  try {
    if (await deps.store.hasEvent(event.id)) return json({ received: true, duplicate: true });
    const outcome = await processStripeEvent(deps, event);
    await deps.store.recordEvent(event.id, event.type);
    // Event type and outcome only: never emails, names or amounts.
    console.info('stripe webhook', event.type, outcome.note);
    return json({ received: true, handled: outcome.handled });
  } catch (e) {
    console.error('stripe webhook: processing failed', event.type, (e as Error)?.message?.slice(0, 120));
    return fail(500, 'Processing failed');
  }
}
