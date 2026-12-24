// =====================================================
// ASRĀR - ENTITLEMENTS (Plus)
// =====================================================
// Single place that answers "is this user on Plus?". Sprint 1 only reads
// it; billing (Sprint 2) will write public.user_entitlements with the
// service role. Users can never set it themselves (no client write policy).
//
// Free users are never blocked from calculating: entitlements only change
// the saved-profile limit and the share-card watermark.
// =====================================================

import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from './supabase';

export const FREE_SAVED_PROFILE_LIMIT = 1;

/** Window event: entitlements may have changed (e.g. after Stripe Checkout); useEntitlements refetches. */
export const ENTITLEMENTS_CHANGED_EVENT = 'asrar:entitlements-changed';
export const PLUS_SAVED_PROFILE_LIMIT = 10;

export interface Entitlements {
  isPlus: boolean;
  savedProfileLimit: number;
  /** Free share cards carry the small asrar.app watermark. */
  showWatermark: boolean;
}

export const FREE_ENTITLEMENTS: Entitlements = {
  isPlus: false,
  savedProfileLimit: FREE_SAVED_PROFILE_LIMIT,
  showWatermark: true,
};

export function entitlementsFor(isPlus: boolean): Entitlements {
  return isPlus
    ? { isPlus: true, savedProfileLimit: PLUS_SAVED_PROFILE_LIMIT, showWatermark: false }
    : FREE_ENTITLEMENTS;
}

/** Same rule as public.is_plus() in migration 009. Exported for tests. */
export function isActivePlus(row: { plan: string; plus_expires_at: string | null } | null, now = new Date()): boolean {
  if (!row || row.plan !== 'plus') return false;
  return row.plus_expires_at === null || new Date(row.plus_expires_at).getTime() > now.getTime();
}

/** Reads the signed-in user's plan. Any error, no session or no Supabase means free. */
export async function fetchEntitlements(userId: string | null | undefined): Promise<Entitlements> {
  if (!supabase || !userId) return FREE_ENTITLEMENTS;
  try {
    // RLS returns only the signed-in user's own row (or none = free).
    const { data, error } = await (supabase as unknown as SupabaseClient)
      .from('user_entitlements')
      .select('plan, plus_expires_at')
      .eq('user_id', userId)
      .maybeSingle();
    if (error || !data) return FREE_ENTITLEMENTS;
    return entitlementsFor(isActivePlus(data as { plan: string; plus_expires_at: string | null }));
  } catch {
    return FREE_ENTITLEMENTS;
  }
}
