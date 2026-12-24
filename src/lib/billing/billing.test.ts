/**
 * Sprint 2 billing: webhook, checkout, download access, prices and
 * migration 010. Stripe and Supabase are replaced by in-memory fakes; the
 * webhook signature is checked with the real Stripe SDK.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import Stripe from 'stripe';
import { describe, expect, it, vi } from 'vitest';
import { buildCheckoutParams, handleCheckout } from './checkout';
import { handlePortal } from './portal';
import { handlePrices, clearPriceCache } from './prices';
import { handlePdfContent, hashToken } from './pdfAccess';
import { handleStripeWebhook } from './webhook';
import type { BillingStore, CustomerRow, EntitlementRow, PdfOrderRow } from './store';
import type { AuthUser } from './http';

const ENV = {
  STRIPE_SECRET_KEY: 'sk_test_x',
  STRIPE_WEBHOOK_SECRET: 'whsec_test',
  STRIPE_PRICE_PLUS_MONTHLY: 'price_month',
  STRIPE_PRICE_PLUS_ANNUAL: 'price_year',
  STRIPE_PRICE_PDF_COMPAT: 'price_pdf',
  STRIPE_PRICE_PDF_COMPAT_PLUS: 'price_pdf_plus',
  NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'service',
  NEXT_PUBLIC_BASE_URL: 'https://www.asrar.app',
};

// ---------------------------------------------------------------- fakes
function memoryStore() {
  const ent = new Map<string, EntitlementRow>();
  const customers = new Map<string, CustomerRow>();
  const events = new Set<string>();
  const orders: PdfOrderRow[] = [];
  const writes = { setPlan: 0, orders: 0 };
  let n = 0;
  const store: BillingStore = {
    async getEntitlement(u) {
      return ent.get(u) ?? null;
    },
    async setPlan(u, plan, exp) {
      writes.setPlan++;
      ent.set(u, { plan, plus_expires_at: plan === 'plus' ? exp : null });
    },
    async getCustomerByUser(u) {
      return customers.get(u) ?? null;
    },
    async getCustomerByStripeId(c) {
      return [...customers.values()].find((r) => r.stripe_customer_id === c) ?? null;
    },
    async upsertCustomer(row) {
      customers.set(row.user_id, row);
    },
    async hasEvent(id) {
      return events.has(id);
    },
    async recordEvent(id) {
      events.add(id);
    },
    async insertPdfOrderIfAbsent(o) {
      if (orders.some((x) => x.stripe_checkout_session_id === o.stripe_checkout_session_id)) return;
      writes.orders++;
      orders.push({
        id: `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`,
        stripe_checkout_session_id: o.stripe_checkout_session_id,
        stripe_payment_intent_id: o.stripe_payment_intent_id,
        user_id: o.user_id,
        product: 'pdf_compat',
        lang: o.lang,
        abjad_system: o.abjad_system,
        amount_total: o.amount_total,
        currency: o.currency,
        status: 'paid',
        download_token_hash: null,
        download_token_expires_at: null,
        created_at: new Date().toISOString(),
      });
    },
    async getPdfOrderBySession(s) {
      return orders.find((o) => o.stripe_checkout_session_id === s) ?? null;
    },
    async getPdfOrderById(id) {
      return orders.find((o) => o.id === id) ?? null;
    },
    async getPdfOrderByTokenHash(h) {
      return orders.find((o) => o.download_token_hash === h) ?? null;
    },
    async setPdfDownloadToken(id, h, exp) {
      const o = orders.find((x) => x.id === id)!;
      o.download_token_hash = h;
      o.download_token_expires_at = exp;
    },
    async markPdfRefundedByPaymentIntent(pi) {
      let c = 0;
      for (const o of orders) if (o.stripe_payment_intent_id === pi) {
        o.status = 'refunded';
        o.download_token_hash = null;
        c++;
      }
      return c;
    },
    async listPdfOrders(u) {
      return orders.filter((o) => o.user_id === u);
    },
  };
  return { store, ent, customers, events, orders, writes };
}

const USERS: Record<string, AuthUser> = {
  'tok-a': { id: 'user-a', email: 'a@example.com' },
  'tok-b': { id: 'user-b', email: 'b@example.com' },
};
const verify = async (t: string) => USERS[t] ?? null;

const realStripe = new Stripe('sk_test_x');

function subscription(over: Partial<Stripe.Subscription> & { periodEnd?: number } = {}): Stripe.Subscription {
  const { periodEnd = 1_900_000_000, ...rest } = over;
  return {
    id: 'sub_1',
    object: 'subscription',
    customer: 'cus_1',
    status: 'active',
    metadata: { app: 'asrar', product: 'plus_monthly', user_id: 'user-a' },
    items: { object: 'list', data: [{ current_period_end: periodEnd } as Stripe.SubscriptionItem], has_more: false, url: '' },
    ...rest,
  } as Stripe.Subscription;
}

function fakeStripe(opts: { subs?: Record<string, Stripe.Subscription>; sessions?: Record<string, object> } = {}) {
  const created: Stripe.Checkout.SessionCreateParams[] = [];
  return {
    created,
    webhooks: realStripe.webhooks,
    subscriptions: {
      retrieve: vi.fn(async (id: string) => {
        const s = opts.subs?.[id];
        if (!s) throw new Error('No such subscription');
        return s;
      }),
    },
    checkout: {
      sessions: {
        create: vi.fn(async (p: Stripe.Checkout.SessionCreateParams) => {
          created.push(p);
          return { id: 'cs_test_new', url: 'https://checkout.stripe.com/c/pay/cs_test_new' };
        }),
        retrieve: vi.fn(async (id: string) => {
          const s = opts.sessions?.[id];
          if (!s) throw Object.assign(new Error('No such checkout.session'), { type: 'StripeInvalidRequestError' });
          return s;
        }),
      },
    },
    billingPortal: { sessions: { create: vi.fn(async () => ({ url: 'https://billing.stripe.com/p/session/x' })) } },
    prices: {
      retrieve: vi.fn(async (id: string) => ({ id, active: true, unit_amount: id === 'price_pdf_plus' ? 450 : 900, currency: 'gbp', recurring: id.includes('month') ? { interval: 'month' } : id.includes('year') ? { interval: 'year' } : null })),
    },
  };
}

function signed(event: object, secret = ENV.STRIPE_WEBHOOK_SECRET) {
  const payload = JSON.stringify(event);
  const header = realStripe.webhooks.generateTestHeaderString({ payload, secret });
  return new Request('https://www.asrar.app/api/webhooks/stripe', { method: 'POST', body: payload, headers: { 'stripe-signature': header } });
}

const evt = (id: string, type: string, object: object) => ({ id, object: 'event', type, data: { object }, api_version: '2026-12-16', created: 1, livemode: false, pending_webhooks: 1, request: null });

const post = (url: string, body: unknown, token?: string) =>
  new Request(url, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) } });

// ---------------------------------------------------------------- webhook
describe('Stripe webhook', () => {
  const deps = (s: ReturnType<typeof memoryStore>, stripe = fakeStripe()) => ({ stripe: stripe as unknown as Stripe, store: s.store, webhookSecret: ENV.STRIPE_WEBHOOK_SECRET, env: ENV });

  it('rejects a bad signature with 400 and writes nothing', async () => {
    const s = memoryStore();
    const res = await handleStripeWebhook(signed(evt('evt_1', 'customer.subscription.updated', subscription()), 'whsec_wrong'), deps(s));
    expect(res.status).toBe(400);
    expect(s.writes.setPlan).toBe(0);
    const unsigned = new Request('https://x/api', { method: 'POST', body: '{}' });
    expect((await handleStripeWebhook(unsigned, deps(s))).status).toBe(400);
  });

  it('answers 503 when the webhook secret or Supabase is not configured', async () => {
    const s = memoryStore();
    const res = await handleStripeWebhook(signed(evt('evt_1', 'x', {})), { ...deps(s), env: { ...ENV, STRIPE_WEBHOOK_SECRET: '' } });
    expect(res.status).toBe(503);
  });

  it('active subscription -> plan plus with the period end; a duplicate event writes nothing more', async () => {
    const s = memoryStore();
    const sub = subscription();
    const stripe = fakeStripe({ subs: { sub_1: sub } });
    const e = evt('evt_sub', 'customer.subscription.updated', sub);
    expect((await handleStripeWebhook(signed(e), deps(s, stripe))).status).toBe(200);
    expect(s.ent.get('user-a')).toEqual({ plan: 'plus', plus_expires_at: new Date(1_900_000_000 * 1000).toISOString() });
    expect(s.customers.get('user-a')?.stripe_customer_id).toBe('cus_1');
    const again = await handleStripeWebhook(signed(e), deps(s, stripe));
    expect(await again.json()).toMatchObject({ duplicate: true });
    expect(s.writes.setPlan).toBe(1);
  });

  it('checkout.session.completed for a subscription grants Plus to client_reference_id', async () => {
    const s = memoryStore();
    const stripe = fakeStripe({ subs: { sub_1: subscription() } });
    const session = { id: 'cs_test_1', mode: 'subscription', client_reference_id: 'user-a', subscription: 'sub_1', metadata: { app: 'asrar', product: 'plus_monthly', user_id: 'user-a' } };
    await handleStripeWebhook(signed(evt('evt_c', 'checkout.session.completed', session)), deps(s, stripe));
    expect(s.ent.get('user-a')?.plan).toBe('plus');
  });

  it('past_due / canceled status -> free; subscription.deleted -> free', async () => {
    const s = memoryStore();
    s.ent.set('user-a', { plan: 'plus', plus_expires_at: null });
    const pastDue = subscription({ status: 'past_due' });
    await handleStripeWebhook(signed(evt('evt_pd', 'customer.subscription.updated', pastDue)), deps(s, fakeStripe({ subs: { sub_1: pastDue } })));
    expect(s.ent.get('user-a')?.plan).toBe('free');

    s.ent.set('user-a', { plan: 'plus', plus_expires_at: null });
    await handleStripeWebhook(signed(evt('evt_del', 'customer.subscription.deleted', subscription({ status: 'canceled' }))), deps(s));
    expect(s.ent.get('user-a')).toEqual({ plan: 'free', plus_expires_at: null });
  });

  it('never grants Plus to a guessed user: metadata and the stored customer must agree', async () => {
    const s = memoryStore();
    s.customers.set('user-b', { user_id: 'user-b', stripe_customer_id: 'cus_1', stripe_subscription_id: 'sub_1' });
    const sub = subscription(); // says user-a, but cus_1 belongs to user-b
    await handleStripeWebhook(signed(evt('evt_m', 'customer.subscription.updated', sub)), deps(s, fakeStripe({ subs: { sub_1: sub } })));
    expect(s.ent.size).toBe(0);
  });

  it('PDF paid -> exactly one pdf_orders row (also on a duplicate delivery); unpaid -> none', async () => {
    const s = memoryStore();
    const session = { id: 'cs_test_pdf', mode: 'payment', payment_status: 'paid', payment_intent: 'pi_1', amount_total: 900, currency: 'gbp', customer_details: { email: 'g@example.com' }, metadata: { app: 'asrar', product: 'pdf_compat', lang: 'ar', abjad_system: 'Maghribi' } };
    await handleStripeWebhook(signed(evt('evt_p1', 'checkout.session.completed', session)), deps(s));
    await handleStripeWebhook(signed(evt('evt_p2', 'checkout.session.async_payment_succeeded', session)), deps(s));
    expect(s.orders).toHaveLength(1);
    expect(s.orders[0]).toMatchObject({ lang: 'ar', abjad_system: 'Maghribi', status: 'paid', user_id: null });
    // No names anywhere in the row.
    expect(Object.keys(s.orders[0]).join(',')).not.toMatch(/name|birth|dob/);

    const unpaid = { ...session, id: 'cs_test_unpaid', payment_status: 'unpaid' };
    await handleStripeWebhook(signed(evt('evt_p3', 'checkout.session.completed', unpaid)), deps(s));
    expect(s.orders).toHaveLength(1);
  });

  it('full refund -> order refunded; partial refund -> unchanged', async () => {
    const s = memoryStore();
    await s.store.insertPdfOrderIfAbsent({ stripe_checkout_session_id: 'cs_test_r', stripe_payment_intent_id: 'pi_r', user_id: null, buyer_email: null, lang: 'en', abjad_system: null, amount_total: 900, currency: 'gbp' });
    await handleStripeWebhook(signed(evt('evt_r1', 'charge.refunded', { id: 'ch_1', payment_intent: 'pi_r', refunded: false, amount_refunded: 100 })), deps(s));
    expect(s.orders[0].status).toBe('paid');
    await handleStripeWebhook(signed(evt('evt_r2', 'charge.refunded', { id: 'ch_1', payment_intent: 'pi_r', refunded: true, amount_refunded: 900 })), deps(s));
    expect(s.orders[0].status).toBe('refunded');
  });

  it('ignores events of other Zaibaitech products (no Asrār marker)', async () => {
    const s = memoryStore();
    const stripe = fakeStripe({ subs: { sub_x: subscription({ id: 'sub_x', metadata: {} }) } });
    const other = [
      evt('evt_o1', 'checkout.session.completed', { id: 'cs_test_o', mode: 'payment', payment_status: 'paid', metadata: { product: 'something-else' } }),
      evt('evt_o2', 'customer.subscription.updated', subscription({ id: 'sub_x', metadata: { user_id: 'user-a' } })),
      evt('evt_o3', 'checkout.session.completed', { id: 'cs_test_o2', mode: 'subscription', client_reference_id: 'user-a', subscription: 'sub_x', metadata: {} }),
      evt('evt_o4', 'charge.refunded', { id: 'ch_o', payment_intent: 'pi_other', refunded: true }),
      evt('evt_o5', 'invoice.paid', { id: 'in_1' }),
    ];
    for (const e of other) {
      const res = await handleStripeWebhook(signed(e), deps(s, stripe));
      expect(res.status, e.type).toBe(200);
      expect(await res.json()).toMatchObject({ handled: false });
    }
    expect(s.ent.size).toBe(0);
    expect(s.orders).toHaveLength(0);
  });
});

// ---------------------------------------------------------------- checkout
describe('Checkout', () => {
  const url = 'https://www.asrar.app/api/checkout';
  const deps = (s: ReturnType<typeof memoryStore>, stripe = fakeStripe(), env: Record<string, string | undefined> = ENV) => ({ stripe: stripe as unknown as Stripe, store: s.store, verify, env });

  it('Plus subscription without a token -> 401', async () => {
    const res = await handleCheckout(post(url, { product: 'plus_monthly', lang: 'en' }), deps(memoryStore()));
    expect(res.status).toBe(401);
  });

  it('a guest can buy the PDF at the standard price; no names in Stripe metadata or URLs', async () => {
    const stripe = fakeStripe();
    const res = await handleCheckout(post(url, { product: 'pdf_compat', lang: 'fr', abjadSystem: 'Mashriqi', name: 'Ahmad' }), deps(memoryStore(), stripe));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, url: 'https://checkout.stripe.com/c/pay/cs_test_new' });
    const p = stripe.created[0];
    expect(p.mode).toBe('payment');
    expect(p.line_items).toEqual([{ price: 'price_pdf', quantity: 1 }]);
    expect(p.metadata).toEqual({ app: 'asrar', product: 'pdf_compat', lang: 'fr', abjad_system: 'Mashriqi' });
    expect(p.success_url).toBe('https://www.asrar.app/fr/plus/dossier?session_id={CHECKOUT_SESSION_ID}');
    expect(p.cancel_url).toBe('https://www.asrar.app/fr/plus/cancel');
    expect(p.locale).toBe('fr');
    expect(p).not.toHaveProperty('payment_method_types');
    expect(JSON.stringify(p)).not.toMatch(/Ahmad/);
    expect(p.client_reference_id).toBeUndefined();
  });

  it('an active Plus member gets the Plus PDF price and is attached to the order', async () => {
    const s = memoryStore();
    s.ent.set('user-a', { plan: 'plus', plus_expires_at: new Date(Date.now() + 86400_000).toISOString() });
    const stripe = fakeStripe();
    await handleCheckout(post(url, { product: 'pdf_compat', lang: 'en' }, 'tok-a'), deps(s, stripe));
    expect(stripe.created[0].line_items).toEqual([{ price: 'price_pdf_plus', quantity: 1 }]);
    expect(stripe.created[0].client_reference_id).toBe('user-a');
    expect(stripe.created[0].customer_email).toBe('a@example.com');
  });

  it('an expired Plus member pays the standard price', async () => {
    const s = memoryStore();
    s.ent.set('user-a', { plan: 'plus', plus_expires_at: new Date(Date.now() - 1000).toISOString() });
    const stripe = fakeStripe();
    await handleCheckout(post(url, { product: 'pdf_compat', lang: 'en' }, 'tok-a'), deps(s, stripe));
    expect(stripe.created[0].line_items).toEqual([{ price: 'price_pdf', quantity: 1 }]);
  });

  it('subscription: client_reference_id, metadata.user_id, existing customer reused, Urdu -> auto locale', async () => {
    const s = memoryStore();
    s.customers.set('user-a', { user_id: 'user-a', stripe_customer_id: 'cus_9', stripe_subscription_id: null });
    const stripe = fakeStripe();
    await handleCheckout(post(url, { product: 'plus_annual', lang: 'ur' }, 'tok-a'), deps(s, stripe));
    const p = stripe.created[0];
    expect(p.mode).toBe('subscription');
    expect(p.line_items).toEqual([{ price: 'price_year', quantity: 1 }]);
    expect(p.client_reference_id).toBe('user-a');
    expect(p.subscription_data?.metadata).toMatchObject({ app: 'asrar', user_id: 'user-a' });
    expect(p.customer).toBe('cus_9');
    expect(p.customer_email).toBeUndefined();
    expect(p.locale).toBe('auto');
    expect(p.success_url).toBe('https://www.asrar.app/ur/plus/success?session_id={CHECKOUT_SESSION_ID}');
  });

  it('an invalid token -> 401 (never silently a guest); already Plus -> 409', async () => {
    expect((await handleCheckout(post(url, { product: 'pdf_compat', lang: 'en' }, 'bad'), deps(memoryStore()))).status).toBe(401);
    const s = memoryStore();
    s.ent.set('user-a', { plan: 'plus', plus_expires_at: null });
    expect((await handleCheckout(post(url, { product: 'plus_monthly', lang: 'en' }, 'tok-a'), deps(s))).status).toBe(409);
  });

  it('missing environment -> 503, nothing sent to Stripe', async () => {
    const stripe = fakeStripe();
    const res = await handleCheckout(post(url, { product: 'pdf_compat', lang: 'en' }), deps(memoryStore(), stripe, { ...ENV, STRIPE_PRICE_PDF_COMPAT_PLUS: undefined }));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ success: false, missing: ['STRIPE_PRICE_PDF_COMPAT_PLUS'] });
    expect(stripe.created).toHaveLength(0);
    expect((await handleCheckout(post(url, { product: 'plus_monthly', lang: 'en' }), { stripe: null, store: null, verify: null, env: {} })).status).toBe(503);
  });

  it('rejects unknown products and languages', async () => {
    expect((await handleCheckout(post(url, { product: 'gold', lang: 'en' }), deps(memoryStore()))).status).toBe(400);
    expect((await handleCheckout(post(url, { product: 'pdf_compat', lang: 'de' }), deps(memoryStore()))).status).toBe(400);
  });

  it('buildCheckoutParams ignores an unknown Abjad system', () => {
    const p = buildCheckoutParams({ product: 'pdf_compat', lang: 'en', abjadSystem: 'Other', user: null, isPlus: false, customerId: null, env: ENV });
    expect(p.metadata).not.toHaveProperty('abjad_system');
  });
});

describe('Customer Portal', () => {
  const url = 'https://www.asrar.app/api/billing/portal';
  it('401 signed out, 404 without a customer, URL for the stored customer', async () => {
    const s = memoryStore();
    const stripe = fakeStripe();
    const d = { stripe: stripe as unknown as Stripe, store: s.store, verify, env: ENV };
    expect((await handlePortal(post(url, { lang: 'en' }), d)).status).toBe(401);
    expect((await handlePortal(post(url, { lang: 'en' }, 'tok-a'), d)).status).toBe(404);
    s.customers.set('user-a', { user_id: 'user-a', stripe_customer_id: 'cus_a', stripe_subscription_id: 'sub_a' });
    const res = await handlePortal(post(url, { lang: 'ar' }, 'tok-a'), d);
    expect(await res.json()).toEqual({ success: true, url: 'https://billing.stripe.com/p/session/x' });
    expect(stripe.billingPortal.sessions.create).toHaveBeenCalledWith({ customer: 'cus_a', return_url: 'https://www.asrar.app/ar/plus', locale: 'auto' });
  });
});

describe('Prices', () => {
  it('returns amounts and currency from Stripe; 503 configured:false when a price id is missing', async () => {
    clearPriceCache();
    const res = await handlePrices({ stripe: fakeStripe() as unknown as Stripe, env: ENV });
    const body = await res.json();
    expect(body.prices.pdf_compat).toEqual({ amount: 900, currency: 'gbp', interval: null });
    expect(body.prices.pdf_compat_plus.amount).toBe(450);
    expect(body.prices.plus_monthly.interval).toBe('month');
    clearPriceCache();
    const off = await handlePrices({ stripe: fakeStripe() as unknown as Stripe, env: { ...ENV, STRIPE_PRICE_PLUS_ANNUAL: '' } });
    expect(off.status).toBe(503);
    expect(await off.json()).toMatchObject({ configured: false });
  });
});

// ---------------------------------------------------------------- download
describe('PDF download access', () => {
  const url = 'https://www.asrar.app/api/pdf/content';
  const paidSession = (over: object = {}) => ({ id: 'cs_test_paid0000001', mode: 'payment', payment_status: 'paid', payment_intent: { id: 'pi_p', latest_charge: { refunded: false } }, amount_total: 900, currency: 'gbp', metadata: { app: 'asrar', product: 'pdf_compat', lang: 'ur' }, ...over });
  const deps = (s: ReturnType<typeof memoryStore>, stripe = fakeStripe(), allow = () => true) => ({ stripe: stripe as unknown as Stripe, store: s.store, verify, allow, ip: '1.2.3.4', env: ENV });

  it('paid session -> content + download token; the order is recorded without names', async () => {
    const s = memoryStore();
    const stripe = fakeStripe({ sessions: { cs_test_paid0000001: paidSession() } });
    const res = await handlePdfContent(post(url, { sessionId: 'cs_test_paid0000001', number: 3, lang: 'ur' }), deps(s, stripe));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.content.theme.title).toBe('صبر');
    expect(body.content.prompts).toHaveLength(6);
    expect(body.downloadToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(s.orders).toHaveLength(1);
    expect(s.orders[0].download_token_hash).toBe(hashToken(body.downloadToken));
    // The token works for a re-download, until it expires.
    const again = await handlePdfContent(post(url, { token: body.downloadToken, number: 3 }), deps(s));
    expect(again.status).toBe(200);
    const later = await handlePdfContent(post(url, { token: body.downloadToken, number: 3 }), { ...deps(s), now: () => Date.now() + 25 * 3600_000 });
    expect(later.status).toBe(410);
  });

  it('unpaid or unknown session -> denied', async () => {
    const s = memoryStore();
    const stripe = fakeStripe({ sessions: { cs_test_unpaid000001: paidSession({ id: 'cs_test_unpaid000001', payment_status: 'unpaid' }), cs_test_other0000001: paidSession({ metadata: { product: 'other' } }) } });
    expect((await handlePdfContent(post(url, { sessionId: 'cs_test_unpaid000001', number: 1 }), deps(s, stripe))).status).toBe(403);
    expect((await handlePdfContent(post(url, { sessionId: 'cs_test_missing00001', number: 1 }), deps(s, stripe))).status).toBe(404);
    expect((await handlePdfContent(post(url, { sessionId: 'cs_test_other0000001', number: 1 }), deps(s, stripe))).status).toBe(404);
    expect((await handlePdfContent(post(url, { sessionId: 'not-a-session', number: 1 }), deps(s, stripe))).status).toBe(404);
    expect((await handlePdfContent(post(url, { token: 'x'.repeat(43), number: 1 }), deps(s, stripe))).status).toBe(404);
    expect(s.orders).toHaveLength(0);
  });

  it('refunded -> denied (webhook-marked, or refunded in Stripe before the webhook arrived)', async () => {
    const s = memoryStore();
    const stripe = fakeStripe({ sessions: { cs_test_paid0000001: paidSession(), cs_test_refund000001: paidSession({ id: 'cs_test_refund000001', payment_intent: { id: 'pi_q', latest_charge: { refunded: true } } }) } });
    const first = await (await handlePdfContent(post(url, { sessionId: 'cs_test_paid0000001', number: 2 }), deps(s, stripe))).json();
    await s.store.markPdfRefundedByPaymentIntent('pi_p');
    expect((await handlePdfContent(post(url, { sessionId: 'cs_test_paid0000001', number: 2 }), deps(s, stripe))).status).toBe(403);
    expect((await handlePdfContent(post(url, { token: first.downloadToken, number: 2 }), deps(s, stripe))).status).toBe(404);
    expect((await handlePdfContent(post(url, { sessionId: 'cs_test_refund000001', number: 2 }), deps(s, stripe))).status).toBe(403);
  });

  it("another user's order -> denied; own order -> allowed; signed out -> 401", async () => {
    const s = memoryStore();
    await s.store.insertPdfOrderIfAbsent({ stripe_checkout_session_id: 'cs_test_a', stripe_payment_intent_id: 'pi_a', user_id: 'user-a', buyer_email: null, lang: 'en', abjad_system: 'Maghribi', amount_total: 450, currency: 'gbp' });
    const id = s.orders[0].id;
    expect((await handlePdfContent(post(url, { orderId: id, number: 5 }, 'tok-b'), deps(s))).status).toBe(404);
    expect((await handlePdfContent(post(url, { orderId: id, number: 5 }), deps(s))).status).toBe(401);
    expect((await handlePdfContent(post(url, { orderId: id, number: 5 }, 'tok-a'), deps(s))).status).toBe(200);
  });

  it('rate-limited and validates the number', async () => {
    const s = memoryStore();
    expect((await handlePdfContent(post(url, { sessionId: 'cs_test_x', number: 1 }), deps(s, fakeStripe(), () => false))).status).toBe(429);
    expect((await handlePdfContent(post(url, { sessionId: 'cs_test_paid0000001', number: 0 }), deps(s))).status).toBe(400);
    expect((await handlePdfContent(post(url, { sessionId: 'cs_test_paid0000001', number: 10 }), deps(s))).status).toBe(400);
  });
});

// ---------------------------------------------------------------- migration 010
describe('migration 010', () => {
  const sql = readFileSync(path.resolve(__dirname, '../../../supabase/migrations/010_create_pdf_orders.sql'), 'utf8');

  it('enables RLS and revokes client writes and TRUNCATE on every table', () => {
    for (const t of ['pdf_orders', 'billing_customers', 'stripe_webhook_events']) {
      expect(sql, t).toMatch(new RegExp(`ALTER TABLE public\\.${t} ENABLE ROW LEVEL SECURITY`));
      expect(sql, t).toMatch(new RegExp(`REVOKE ALL ON public\\.${t} FROM anon`));
      expect(sql, t).toMatch(new RegExp(`REVOKE (ALL|INSERT, UPDATE, DELETE, TRUNCATE|TRUNCATE) ON public\\.${t} FROM authenticated`));
    }
    expect(sql).toMatch(/REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public\.pdf_orders FROM authenticated/);
    expect(sql).toMatch(/CREATE POLICY "Users can view own pdf orders"[\s\S]*?FOR SELECT[\s\S]*?USING \(auth\.uid\(\) = user_id\)/);
  });

  it('only pdf_orders has a policy, and it is SELECT only', () => {
    const policies = sql.match(/CREATE POLICY[\s\S]*?;/g) ?? [];
    expect(policies).toHaveLength(1);
    expect(policies[0]).toMatch(/ON public\.pdf_orders\s+FOR SELECT/);
  });

  it('stores no names, mothers names or birth dates, and only a hash of the download token', () => {
    const create = sql.match(/CREATE TABLE IF NOT EXISTS public\.pdf_orders \(([\s\S]*?)\n\);/)![1];
    expect(create).not.toMatch(/name|birth|dob/i);
    expect(create).toMatch(/download_token_hash text/);
    expect(create).not.toMatch(/download_token text/);
  });
});
