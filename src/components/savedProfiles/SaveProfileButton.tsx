'use client';

/**
 * "Save this profile" on a result. Signed-out visitors see the existing
 * sign-in modal (the calculation itself never needs an account). Hidden
 * when Supabase is not configured.
 */
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { BookmarkPlus } from 'lucide-react';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useSavedProfiles } from '@/src/hooks/useSavedProfiles';
import { AuthModal } from '@/src/components/AuthModal';
import type { Tool } from '@/src/lib/analytics';
import { SaveProfileDialog, type ProfileCandidate } from './SaveProfileDialog';

interface Props {
  candidates: ProfileCandidate[];
  tool: Tool;
  className?: string;
}

export function SaveProfileButton({ candidates, tool, className = '' }: Props) {
  const { t } = useLanguage();
  const saved = useSavedProfiles();
  const [open, setOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  if (!saved.isConfigured) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => (saved.isSignedIn ? setOpen(true) : setAuthOpen(true))}
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold shadow-lg transition-colors text-sm sm:text-base ${className}`}
        title={saved.isSignedIn ? undefined : t.savedProfiles.signInToSave}
      >
        <BookmarkPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>{t.savedProfiles.saveThis}</span>
      </button>
      <SaveProfileDialog open={open} onClose={() => setOpen(false)} saved={saved} candidates={candidates} tool={tool} />
      {/* Portal, as the result containers may use CSS transforms (which trap fixed overlays). */}
      {authOpen && createPortal(<AuthModal isOpen onClose={() => setAuthOpen(false)} />, document.body)}
    </>
  );
}
