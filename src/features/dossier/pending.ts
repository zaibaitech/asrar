'use client';

/**
 * The two names for a dossier, kept in this tab's sessionStorage between the
 * result page and the page Stripe returns to. They never leave the device:
 * not in the Checkout request, not in Stripe, not in the URL.
 */
import type { DossierInput } from './compute';

const KEY = 'asrar.dossier.pending';
const TOKENS = 'asrar.dossier.tokens';

export function savePendingDossier(input: DossierInput) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...input, savedAt: Date.now() }));
  } catch {
    /* private mode: the dossier page asks for the names instead */
  }
}

export function clearPendingDossier() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function loadPendingDossier(): DossierInput | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    const ok = (p: unknown) => !!p && typeof (p as { arabicName?: unknown }).arabicName === 'string' && typeof (p as { name?: unknown }).name === 'string';
    if (!ok(v.person1) || !ok(v.person2)) return null;
    return { person1: v.person1, person2: v.person2, system: v.system === 'Mashriqi' ? 'Mashriqi' : 'Maghribi' };
  } catch {
    return null;
  }
}

/** Download tokens by proof key (session id / order id), so re-renders in this tab do not ask Stripe again. */
export function rememberToken(key: string, token: string) {
  try {
    const all = JSON.parse(sessionStorage.getItem(TOKENS) || '{}');
    all[key] = token;
    sessionStorage.setItem(TOKENS, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

export function recallToken(key: string): string | null {
  try {
    return JSON.parse(sessionStorage.getItem(TOKENS) || '{}')[key] ?? null;
  } catch {
    return null;
  }
}
