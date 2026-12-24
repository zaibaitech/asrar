/**
 * The few database operations billing needs, behind a small interface so
 * the route logic can be tested with an in-memory store. The real store
 * uses a service-role Supabase client (server only; the key never reaches
 * the browser).
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AbjadSystemName, BillingLang } from './config';

export interface EntitlementRow {
  plan: string;
  plus_expires_at: string | null;
}

export interface CustomerRow {
  user_id: string;
  stripe_customer_id: string;
  stripe_subscription_id: string | null;
}

export interface PdfOrderRow {
  id: string;
  stripe_checkout_session_id: string;
  stripe_payment_intent_id: string | null;
  user_id: string | null;
  product: 'pdf_compat';
  lang: BillingLang | null;
  abjad_system: AbjadSystemName | null;
  amount_total: number | null;
  currency: string | null;
  status: 'paid' | 'refunded';
  download_token_hash: string | null;
  download_token_expires_at: string | null;
  created_at: string;
}

export type NewPdfOrder = Pick<
  PdfOrderRow,
  'stripe_checkout_session_id' | 'stripe_payment_intent_id' | 'user_id' | 'lang' | 'abjad_system' | 'amount_total' | 'currency'
> & { buyer_email: string | null };

export interface BillingStore {
  getEntitlement(userId: string): Promise<EntitlementRow | null>;
  setPlan(userId: string, plan: 'free' | 'plus', plusExpiresAt: string | null): Promise<void>;
  getCustomerByUser(userId: string): Promise<CustomerRow | null>;
  getCustomerByStripeId(customerId: string): Promise<CustomerRow | null>;
  upsertCustomer(row: CustomerRow): Promise<void>;
  hasEvent(eventId: string): Promise<boolean>;
  recordEvent(eventId: string, type: string): Promise<void>;
  /** Inserts the order unless one already exists for that Checkout session (never overwrites, so a refund stays refunded). */
  insertPdfOrderIfAbsent(order: NewPdfOrder): Promise<void>;
  getPdfOrderBySession(sessionId: string): Promise<PdfOrderRow | null>;
  getPdfOrderById(id: string): Promise<PdfOrderRow | null>;
  getPdfOrderByTokenHash(hash: string): Promise<PdfOrderRow | null>;
  setPdfDownloadToken(orderId: string, hash: string, expiresAt: string): Promise<void>;
  markPdfRefundedByPaymentIntent(paymentIntentId: string): Promise<number>;
  listPdfOrders(userId: string): Promise<Pick<PdfOrderRow, 'id' | 'lang' | 'abjad_system' | 'status' | 'created_at'>[]>;
}

/** Service-role client, or null when the variables are missing. */
export function createAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

const ORDER_COLUMNS =
  'id, stripe_checkout_session_id, stripe_payment_intent_id, user_id, product, lang, abjad_system, amount_total, currency, status, download_token_hash, download_token_expires_at, created_at';

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(`billing store: ${res.error.message}`);
  return res.data;
}

export function supabaseBillingStore(db: SupabaseClient): BillingStore {
  return {
    async getEntitlement(userId) {
      return check(await db.from('user_entitlements').select('plan, plus_expires_at').eq('user_id', userId).maybeSingle()) as EntitlementRow | null;
    },
    async setPlan(userId, plan, plusExpiresAt) {
      check(
        await db
          .from('user_entitlements')
          .upsert({ user_id: userId, plan, plus_expires_at: plan === 'plus' ? plusExpiresAt : null }, { onConflict: 'user_id' }),
      );
    },
    async getCustomerByUser(userId) {
      return check(
        await db.from('billing_customers').select('user_id, stripe_customer_id, stripe_subscription_id').eq('user_id', userId).maybeSingle(),
      ) as CustomerRow | null;
    },
    async getCustomerByStripeId(customerId) {
      return check(
        await db
          .from('billing_customers')
          .select('user_id, stripe_customer_id, stripe_subscription_id')
          .eq('stripe_customer_id', customerId)
          .maybeSingle(),
      ) as CustomerRow | null;
    },
    async upsertCustomer(row) {
      check(await db.from('billing_customers').upsert(row, { onConflict: 'user_id' }));
    },
    async hasEvent(eventId) {
      const data = check(await db.from('stripe_webhook_events').select('event_id').eq('event_id', eventId).maybeSingle());
      return Boolean(data);
    },
    async recordEvent(eventId, type) {
      check(await db.from('stripe_webhook_events').upsert({ event_id: eventId, type }, { onConflict: 'event_id', ignoreDuplicates: true }));
    },
    async insertPdfOrderIfAbsent(order) {
      check(
        await db
          .from('pdf_orders')
          .upsert({ ...order, product: 'pdf_compat', status: 'paid' }, { onConflict: 'stripe_checkout_session_id', ignoreDuplicates: true }),
      );
    },
    async getPdfOrderBySession(sessionId) {
      return check(await db.from('pdf_orders').select(ORDER_COLUMNS).eq('stripe_checkout_session_id', sessionId).maybeSingle()) as PdfOrderRow | null;
    },
    async getPdfOrderById(id) {
      return check(await db.from('pdf_orders').select(ORDER_COLUMNS).eq('id', id).maybeSingle()) as PdfOrderRow | null;
    },
    async getPdfOrderByTokenHash(hash) {
      return check(await db.from('pdf_orders').select(ORDER_COLUMNS).eq('download_token_hash', hash).maybeSingle()) as PdfOrderRow | null;
    },
    async setPdfDownloadToken(orderId, hash, expiresAt) {
      check(await db.from('pdf_orders').update({ download_token_hash: hash, download_token_expires_at: expiresAt }).eq('id', orderId));
    },
    async markPdfRefundedByPaymentIntent(paymentIntentId) {
      const data = check(
        await db
          .from('pdf_orders')
          .update({ status: 'refunded', download_token_hash: null, download_token_expires_at: null })
          .eq('stripe_payment_intent_id', paymentIntentId)
          .select('id'),
      ) as { id: string }[] | null;
      return data?.length ?? 0;
    },
    async listPdfOrders(userId) {
      return (check(
        await db
          .from('pdf_orders')
          .select('id, lang, abjad_system, status, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(50),
      ) ?? []) as Pick<PdfOrderRow, 'id' | 'lang' | 'abjad_system' | 'status' | 'created_at'>[];
    },
  };
}
