// =====================================================
// ASRĀR - SAVED FAMILY PROFILES HOOK
// =====================================================
// Signed-in users only. Signed-out visitors get an empty list and never
// trigger a request. Never sends names or dates to analytics.
// =====================================================

'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { ENTITLEMENTS_CHANGED_EVENT, FREE_ENTITLEMENTS, fetchEntitlements, type Entitlements } from '../lib/entitlements';
import {
  createSavedProfile,
  deleteAllSavedProfiles,
  deleteSavedProfile,
  downloadExport,
  listSavedProfiles,
  updateSavedProfile,
  type SavedProfile,
  type SavedProfileError,
  type SavedProfileInput,
} from '../lib/savedProfiles';

/** Plan of the signed-in user (free when signed out or Supabase is off). */
export function useEntitlements(): Entitlements {
  const { user } = useAuth();
  const [ent, setEnt] = useState<Entitlements>(FREE_ENTITLEMENTS);
  useEffect(() => {
    let alive = true;
    if (!user) {
      setEnt(FREE_ENTITLEMENTS);
      return;
    }
    const load = () => fetchEntitlements(user.id).then((e) => alive && setEnt(e));
    load();
    // Fired after returning from Stripe Checkout (src/features/billing/client.ts), so Plus shows without a reload.
    window.addEventListener(ENTITLEMENTS_CHANGED_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(ENTITLEMENTS_CHANGED_EVENT, load);
    };
  }, [user]);
  return ent;
}

export function useSavedProfiles() {
  const { user, isLoading: authLoading } = useAuth();
  const entitlements = useEntitlements();
  const configured = isSupabaseConfigured();
  const [profiles, setProfiles] = useState<SavedProfile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<SavedProfileError | null>(null);

  const refresh = useCallback(async () => {
    if (!user || !configured) {
      setProfiles([]);
      return;
    }
    setIsLoading(true);
    const res = await listSavedProfiles();
    if (res.error) setError(res.error);
    else {
      setProfiles(res.data);
      setError(null);
    }
    setIsLoading(false);
  }, [user, configured]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const create = useCallback(
    async (input: SavedProfileInput, consentGiven: boolean) => {
      const res = await createSavedProfile(input, consentGiven);
      if (res.data) setProfiles((p) => [...p, res.data]);
      return res;
    },
    [],
  );

  const update = useCallback(async (id: string, input: SavedProfileInput) => {
    const res = await updateSavedProfile(id, input);
    if (res.data) setProfiles((p) => p.map((x) => (x.id === id ? res.data : x)));
    return res;
  }, []);

  const remove = useCallback(async (id: string) => {
    const res = await deleteSavedProfile(id);
    if (res.data) setProfiles((p) => p.filter((x) => x.id !== id));
    return res;
  }, []);

  const removeAll = useCallback(async () => {
    const res = await deleteAllSavedProfiles();
    if (res.data) setProfiles([]);
    return res;
  }, []);

  const exportJson = useCallback(() => downloadExport(profiles), [profiles]);

  return {
    profiles,
    isLoading: isLoading || authLoading,
    error,
    isSignedIn: Boolean(user),
    isConfigured: configured,
    entitlements,
    limit: entitlements.savedProfileLimit,
    atLimit: profiles.length >= entitlements.savedProfileLimit,
    refresh,
    create,
    update,
    remove,
    removeAll,
    exportJson,
  };
}
