// =====================================================
// ASRĀR - SAVED FAMILY PROFILES
// =====================================================
// CRUD + export for public.saved_family_profiles (migration 009).
//
// PRIVACY:
// - Nothing is written unless a signed-in user explicitly saves, after
//   ticking the consent box (consent_given_at is required).
// - Calculations never depend on this module; anonymous use stays local.
// - Never log or send names / mother's names / birth dates to analytics.
// - Row Level Security limits every query to the owner; the limit
//   (1 free / 10 Plus) is enforced by a database trigger.
// =====================================================

import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from './supabase';

// The hand-written Database type (src/types/database.types.ts) predates the
// supabase-js Relationships field, so typed table calls resolve to `never`
// (profile.ts works around it with @ts-expect-error). Use an untyped client
// here and type the rows with SavedProfile instead.
const db = () => supabase as unknown as SupabaseClient;

export const RELATIONSHIPS = ['self', 'mother', 'father', 'spouse', 'child', 'sibling', 'relative', 'friend', 'other'] as const;
export type Relationship = (typeof RELATIONSHIPS)[number];

export interface SavedProfile {
  id: string;
  user_id: string;
  label: string;
  person_name: string | null;
  mother_name: string | null;
  date_of_birth: string | null;
  relationship: Relationship | null;
  consent_given_at: string;
  created_at: string;
  updated_at: string;
}

export interface SavedProfileInput {
  label: string;
  person_name?: string | null;
  mother_name?: string | null;
  /** YYYY-MM-DD */
  date_of_birth?: string | null;
  relationship?: Relationship | null;
}

export type SavedProfileErrorCode = 'not_configured' | 'not_signed_in' | 'consent_required' | 'limit_reached' | 'invalid' | 'unknown';

export class SavedProfileError extends Error {
  constructor(public code: SavedProfileErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'SavedProfileError';
  }
}

export type Result<T> = { data: T; error: null } | { data: null; error: SavedProfileError };

const TABLE = 'saved_family_profiles';
const LIMIT_MESSAGE = 'saved_profile_limit_reached';

const trimOrNull = (v: string | null | undefined, max: number): string | null => {
  const s = (v ?? '').trim();
  return s ? s.slice(0, max) : null;
};

/** Normalise and validate user input before it reaches the database. Exported for tests. */
export function cleanInput(input: SavedProfileInput): SavedProfileInput {
  const label = (input.label ?? '').trim().slice(0, 60);
  if (!label) throw new SavedProfileError('invalid', 'label');
  const dob = trimOrNull(input.date_of_birth, 10);
  if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) throw new SavedProfileError('invalid', 'date_of_birth');
  const relationship = input.relationship && (RELATIONSHIPS as readonly string[]).includes(input.relationship) ? input.relationship : null;
  return {
    label,
    person_name: trimOrNull(input.person_name, 120),
    mother_name: trimOrNull(input.mother_name, 120),
    date_of_birth: dob,
    relationship,
  };
}

/** Maps a Supabase/Postgres error to a code the UI can explain. Exported for tests. */
export function toSavedProfileError(err: unknown): SavedProfileError {
  if (err instanceof SavedProfileError) return err;
  const msg = typeof err === 'object' && err && 'message' in err ? String((err as { message: unknown }).message) : String(err);
  if (msg.includes(LIMIT_MESSAGE)) return new SavedProfileError('limit_reached');
  return new SavedProfileError('unknown', msg);
}

async function currentUserId(): Promise<string> {
  if (!supabase) throw new SavedProfileError('not_configured');
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new SavedProfileError('not_signed_in');
  return data.user.id;
}

export async function listSavedProfiles(): Promise<Result<SavedProfile[]>> {
  try {
    const userId = await currentUserId();
    const { data, error } = await db()
      .from(TABLE)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return { data: (data ?? []) as SavedProfile[], error: null };
  } catch (e) {
    return { data: null, error: toSavedProfileError(e) };
  }
}

/**
 * Save a profile. `consentGiven` must come from the consent checkbox the
 * user ticked in the same dialog; without it nothing is sent.
 */
export async function createSavedProfile(input: SavedProfileInput, consentGiven: boolean): Promise<Result<SavedProfile>> {
  try {
    if (!consentGiven) throw new SavedProfileError('consent_required');
    const clean = cleanInput(input);
    const userId = await currentUserId();
    const { data, error } = await db()
      .from(TABLE)
      .insert({ ...clean, label: clean.label, user_id: userId, consent_given_at: new Date().toISOString() })
      .select('*')
      .single();
    if (error) throw error;
    return { data: data as SavedProfile, error: null };
  } catch (e) {
    return { data: null, error: toSavedProfileError(e) };
  }
}

export async function updateSavedProfile(id: string, input: SavedProfileInput): Promise<Result<SavedProfile>> {
  try {
    const clean = cleanInput(input);
    const userId = await currentUserId();
    const { data, error } = await db()
      .from(TABLE)
      .update({ ...clean, label: clean.label })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return { data: data as SavedProfile, error: null };
  } catch (e) {
    return { data: null, error: toSavedProfileError(e) };
  }
}

export async function deleteSavedProfile(id: string): Promise<Result<true>> {
  try {
    const userId = await currentUserId();
    const { error } = await db().from(TABLE).delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
    return { data: true, error: null };
  } catch (e) {
    return { data: null, error: toSavedProfileError(e) };
  }
}

export async function deleteAllSavedProfiles(): Promise<Result<true>> {
  try {
    const userId = await currentUserId();
    const { error } = await db().from(TABLE).delete().eq('user_id', userId);
    if (error) throw error;
    return { data: true, error: null };
  } catch (e) {
    return { data: null, error: toSavedProfileError(e) };
  }
}

/** JSON the user downloads: their own data only, without internal ids. Exported for tests. */
export function buildExport(profiles: SavedProfile[], now = new Date()): string {
  return JSON.stringify(
    {
      app: 'asrar.app',
      exported_at: now.toISOString(),
      saved_profiles: profiles.map((p) => ({
        label: p.label,
        relationship: p.relationship,
        person_name: p.person_name,
        mother_name: p.mother_name,
        date_of_birth: p.date_of_birth,
        consent_given_at: p.consent_given_at,
        created_at: p.created_at,
        updated_at: p.updated_at,
      })),
    },
    null,
    2,
  );
}

/** Browser download of the export. Runs locally; nothing is uploaded. */
export function downloadExport(profiles: SavedProfile[]): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([buildExport(profiles)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `asrar-saved-profiles-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
