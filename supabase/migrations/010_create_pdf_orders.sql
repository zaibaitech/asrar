-- =====================================================
-- ASRĀR - BILLING: PDF ORDERS, STRIPE CUSTOMERS, WEBHOOK LOG (Sprint 2)
-- =====================================================
-- Stripe Checkout (Asrār Plus subscription, Compatibility Deep PDF) writes
-- here through the Stripe webhook and the PDF download route, both with the
-- service role. Plus itself is still public.user_entitlements (migration
-- 009): the webhook sets plan / plus_expires_at there.
--
-- Security model (same as 009):
-- - RLS on every table.
-- - pdf_orders: a signed-in user can READ their own orders (a few columns
--   only, see the column-level GRANT); nobody can write from the client.
-- - billing_customers and stripe_webhook_events: no client access at all.
-- - Supabase's default privileges grant TRUNCATE to anon/authenticated, and
--   TRUNCATE ignores RLS, so it is revoked explicitly.
--
-- Privacy: no names, mother's names or birth dates are stored. The PDF is
-- generated in the buyer's browser; the server only records that an order
-- was paid. The download token is stored as a SHA-256 hash.
--
-- Requires public.handle_updated_at() (migration 003).
-- Apply manually (Mario). Not applied by CI.
-- =====================================================

-- -----------------------------------------------------
-- 1. PDF orders
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pdf_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_checkout_session_id text UNIQUE NOT NULL,
  stripe_payment_intent_id text,
  user_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  buyer_email text,
  product text NOT NULL DEFAULT 'pdf_compat' CHECK (product IN ('pdf_compat')),
  lang text CHECK (lang IN ('en', 'fr', 'ar', 'ur')),
  abjad_system text NULL CHECK (abjad_system IN ('Maghribi', 'Mashriqi')),
  amount_total integer,
  currency text,
  status text NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'refunded')),
  -- SHA-256 (hex) of a random download token handed to the buyer's browser.
  download_token_hash text,
  -- The token stops working after this time; a fresh one is issued from the
  -- Checkout session id or, for signed-in buyers, from their account.
  download_token_expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.pdf_orders IS
  'Paid Compatibility Deep PDF orders. No names or birth dates. Written only by the service role.';

CREATE INDEX IF NOT EXISTS pdf_orders_user_id_idx ON public.pdf_orders (user_id);
CREATE INDEX IF NOT EXISTS pdf_orders_payment_intent_idx ON public.pdf_orders (stripe_payment_intent_id);
CREATE UNIQUE INDEX IF NOT EXISTS pdf_orders_download_token_hash_idx
  ON public.pdf_orders (download_token_hash) WHERE download_token_hash IS NOT NULL;

ALTER TABLE public.pdf_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own pdf orders" ON public.pdf_orders;
CREATE POLICY "Users can view own pdf orders"
ON public.pdf_orders
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

REVOKE ALL ON public.pdf_orders FROM anon;
REVOKE ALL ON public.pdf_orders FROM authenticated;
-- Only these columns are readable by the owner (not the Stripe ids, the
-- email or the token hash).
GRANT SELECT (id, product, lang, abjad_system, amount_total, currency, status, created_at)
  ON public.pdf_orders TO authenticated;
-- Explicit, because Supabase's default privileges give authenticated TRUNCATE, which ignores RLS.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.pdf_orders FROM authenticated;

DROP TRIGGER IF EXISTS set_updated_at ON public.pdf_orders;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.pdf_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- -----------------------------------------------------
-- 2. Stripe customer per user (service role only)
-- -----------------------------------------------------
-- Kept out of user_entitlements so that table stays a plain, readable
-- "which plan" row and Stripe ids are never exposed to the client.
CREATE TABLE IF NOT EXISTS public.billing_customers (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_customer_id text UNIQUE NOT NULL,
  stripe_subscription_id text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.billing_customers IS
  'Stripe customer / subscription of each user. Service role only (no client access).';

ALTER TABLE public.billing_customers ENABLE ROW LEVEL SECURITY;
-- No policies: RLS denies every client request.
REVOKE ALL ON public.billing_customers FROM anon;
REVOKE ALL ON public.billing_customers FROM authenticated;
REVOKE TRUNCATE ON public.billing_customers FROM authenticated;

DROP TRIGGER IF EXISTS set_updated_at ON public.billing_customers;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.billing_customers
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- -----------------------------------------------------
-- 3. Processed Stripe webhook events (idempotency, service role only)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stripe_webhook_events (
  event_id text PRIMARY KEY,
  type text,
  processed_at timestamptz DEFAULT now()
);

COMMENT ON TABLE public.stripe_webhook_events IS
  'Stripe event ids already processed by /api/webhooks/stripe. Service role only.';

ALTER TABLE public.stripe_webhook_events ENABLE ROW LEVEL SECURITY;
-- No policies: RLS denies every client request.
REVOKE ALL ON public.stripe_webhook_events FROM anon;
REVOKE ALL ON public.stripe_webhook_events FROM authenticated;
REVOKE TRUNCATE ON public.stripe_webhook_events FROM authenticated;
