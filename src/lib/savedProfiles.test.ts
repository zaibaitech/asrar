import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildExport,
  cleanInput,
  createSavedProfile,
  SavedProfileError,
  toSavedProfileError,
  type SavedProfile,
} from './savedProfiles';
import { entitlementsFor, FREE_ENTITLEMENTS, isActivePlus } from './entitlements';
import { sanitizeEventParams } from './analytics';

const migration = readFileSync(join(__dirname, '../../supabase/migrations/009_create_saved_family_profiles.sql'), 'utf8');

describe('saved profiles: input', () => {
  it('trims, caps lengths and drops unknown relationships', () => {
    const c = cleanInput({ label: '  Mother  ', person_name: ' Aminata ', mother_name: '', relationship: 'boss' as never });
    expect(c).toEqual({ label: 'Mother', person_name: 'Aminata', mother_name: null, date_of_birth: null, relationship: null });
    expect(cleanInput({ label: 'x'.repeat(80) }).label).toHaveLength(60);
  });

  it('rejects an empty label and malformed dates', () => {
    expect(() => cleanInput({ label: '   ' })).toThrow(SavedProfileError);
    expect(() => cleanInput({ label: 'Me', date_of_birth: '17/04/1990' })).toThrow(SavedProfileError);
    expect(cleanInput({ label: 'Me', date_of_birth: '1990-04-17' }).date_of_birth).toBe('1990-04-17');
  });

  it('never sends anything without consent', async () => {
    const res = await createSavedProfile({ label: 'Me', person_name: 'A' }, false);
    expect(res.error?.code).toBe('consent_required');
  });

  it('maps the database limit error to limit_reached', () => {
    expect(toSavedProfileError({ message: 'saved_profile_limit_reached' }).code).toBe('limit_reached');
    expect(toSavedProfileError(new Error('boom')).code).toBe('unknown');
  });
});

describe('saved profiles: export', () => {
  it('contains the user data without internal ids', () => {
    const p: SavedProfile = {
      id: 'row-uuid',
      user_id: 'user-uuid',
      label: 'Mother',
      person_name: 'Khadija',
      mother_name: 'Maryam',
      date_of_birth: '1960-01-02',
      relationship: 'mother',
      consent_given_at: '2026-12-24T10:00:00.000Z',
      created_at: '2026-12-24T10:00:00.000Z',
      updated_at: '2026-12-24T10:00:00.000Z',
    };
    const json = JSON.parse(buildExport([p], new Date('2026-12-24T12:00:00Z')));
    expect(json.saved_profiles).toHaveLength(1);
    expect(json.saved_profiles[0]).toMatchObject({ label: 'Mother', person_name: 'Khadija', mother_name: 'Maryam', date_of_birth: '1960-01-02' });
    expect(JSON.stringify(json)).not.toContain('row-uuid');
    expect(JSON.stringify(json)).not.toContain('user-uuid');
  });
});

describe('entitlements', () => {
  it('free by default: 1 profile and watermark', () => {
    expect(FREE_ENTITLEMENTS).toEqual({ isPlus: false, savedProfileLimit: 1, showWatermark: true });
    expect(entitlementsFor(true)).toEqual({ isPlus: true, savedProfileLimit: 10, showWatermark: false });
  });

  it('isActivePlus follows public.is_plus (plan + expiry)', () => {
    const now = new Date('2026-12-24T00:00:00Z');
    expect(isActivePlus(null, now)).toBe(false);
    expect(isActivePlus({ plan: 'free', plus_expires_at: null }, now)).toBe(false);
    expect(isActivePlus({ plan: 'plus', plus_expires_at: null }, now)).toBe(true);
    expect(isActivePlus({ plan: 'plus', plus_expires_at: '2027-01-01T00:00:00Z' }, now)).toBe(true);
    expect(isActivePlus({ plan: 'plus', plus_expires_at: '2026-12-01T00:00:00Z' }, now)).toBe(false);
  });
});

describe('migration 009 (static checks; behaviour was tested on Postgres 16, see PR)', () => {
  it('enables RLS on both tables with owner-only policies and no anon access', () => {
    expect(migration).toMatch(/ALTER TABLE public\.saved_family_profiles ENABLE ROW LEVEL SECURITY/);
    expect(migration).toMatch(/ALTER TABLE public\.user_entitlements ENABLE ROW LEVEL SECURITY/);
    for (const op of ['SELECT', 'INSERT', 'UPDATE', 'DELETE']) {
      expect(migration).toMatch(new RegExp(`ON public\\.saved_family_profiles\\s+FOR ${op}\\s+TO authenticated`));
    }
    expect(migration).toMatch(/REVOKE ALL ON public\.saved_family_profiles FROM anon/);
    expect(migration).not.toMatch(/TO anon/);
  });

  it('users cannot write their own Plus flag', () => {
    expect(migration).not.toMatch(/ON public\.user_entitlements\s+FOR (INSERT|UPDATE|DELETE|ALL)/);
    expect(migration).toMatch(/REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public\.user_entitlements FROM authenticated/);
    expect(migration).toMatch(/REVOKE TRUNCATE ON public\.saved_family_profiles FROM authenticated/);
    expect(migration).not.toMatch(/profiles\s+ADD COLUMN.*is_plus/i);
    expect(migration).toMatch(/REVOKE ALL ON FUNCTION public\.is_plus\(uuid\) FROM PUBLIC, anon, authenticated/);
  });

  it('enforces 1 (free) / 10 (Plus) saved profiles in a BEFORE INSERT trigger', () => {
    expect(migration).toMatch(/BEFORE INSERT ON public\.saved_family_profiles/);
    expect(migration).toMatch(/CASE WHEN public\.is_plus\(NEW\.user_id\) THEN 10 ELSE 1 END/);
    expect(migration).toMatch(/consent_given_at timestamptz NOT NULL/);
    expect(migration).toMatch(/ON DELETE CASCADE/);
  });
});

describe('analytics for Sprint 1 events carry enums only', () => {
  it('drops names, dates and unknown keys', () => {
    expect(sanitizeEventParams('share_card_created', { tool: 'burj', lang: 'ar', name: 'Aminata' })).toEqual({ tool: 'burj', lang: 'ar' });
    expect(sanitizeEventParams('saved_profile_created', { tool: 'compatibility', lang: 'ur', mother_name: 'X', dob: '1990-01-01' })).toEqual({ tool: 'compatibility', lang: 'ur' });
    expect(sanitizeEventParams('share_click', { tool: 'manazil', method: 'save_image' })).toEqual({ tool: 'manazil', method: 'save_image' });
    expect(sanitizeEventParams('share_card_created', { tool: 'Aminata', lang: 'xx' })).toEqual({});
  });
});
