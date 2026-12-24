/**
 * Real dependencies for the billing routes (server only): the Stripe SDK,
 * the service-role Supabase store and the access-token verifier. Each is
 * null when its environment variables are missing, and the route then
 * answers 503 instead of crashing.
 */
import Stripe from 'stripe';
import { createAdminClient, supabaseBillingStore, type BillingStore } from './store';
import { supabaseTokenVerifier, type VerifyToken } from './http';

let stripeClient: Stripe | null = null;

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!stripeClient) stripeClient = new Stripe(key, { appInfo: { name: 'asrar.app' }, maxNetworkRetries: 2 });
  return stripeClient;
}

export function getBillingDeps(): { stripe: Stripe | null; store: BillingStore | null; verify: VerifyToken | null } {
  const admin = createAdminClient();
  return { stripe: getStripe(), store: admin ? supabaseBillingStore(admin) : null, verify: admin ? supabaseTokenVerifier(admin) : null };
}
