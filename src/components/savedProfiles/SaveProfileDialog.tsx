'use client';

/**
 * Consent dialog for saving a family profile to the signed-in account.
 * Nothing is sent until the user ticks the consent box and presses Save.
 */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { LimitReachedMessage } from './LimitReachedMessage';
import { RELATIONSHIPS, type Relationship, type SavedProfileInput } from '@/src/lib/savedProfiles';
import type { useSavedProfiles } from '@/src/hooks/useSavedProfiles';
import { trackEvent, toLang, type Tool } from '@/src/lib/analytics';

export interface ProfileCandidate {
  key: 'self' | 'person1' | 'person2';
  person_name?: string | null;
  mother_name?: string | null;
  date_of_birth?: string | null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  saved: ReturnType<typeof useSavedProfiles>;
  /** Prefill options from a result; empty for a blank profile. */
  candidates?: ProfileCandidate[];
  /** Analytics tool id of the page the save came from. */
  tool?: Tool;
}

const inputCls =
  'w-full min-h-[44px] px-3 py-2 rounded-lg bg-slate-800 border border-white/15 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500';

export function SaveProfileDialog({ open, onClose, saved, candidates = [], tool }: Props) {
  const { t, uiLanguage } = useLanguage();
  const s = t.savedProfiles;
  const dir = uiLanguage === 'ar' || uiLanguage === 'ur' ? 'rtl' : 'ltr';
  const [pick, setPick] = useState(0);
  const [label, setLabel] = useState('');
  const [relationship, setRelationship] = useState<Relationship | ''>('');
  const [personName, setPersonName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [dob, setDob] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'limit' | 'error'>('idle');
  const ref = useRef<HTMLDivElement>(null);

  // Reset the form from the chosen candidate every time the dialog opens.
  useEffect(() => {
    if (!open) return;
    const c = candidates[pick];
    setPersonName(c?.person_name ?? '');
    setMotherName(c?.mother_name ?? '');
    setDob(c?.date_of_birth ?? '');
    setConsent(false);
    setStatus(saved.atLimit ? 'limit' : 'idle');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pick]);

  useEffect(() => {
    if (!open) return;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const canSave = consent && label.trim().length > 0 && status !== 'saving' && status !== 'limit';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setStatus('saving');
    const input: SavedProfileInput = {
      label,
      relationship: relationship || null,
      person_name: personName,
      mother_name: motherName,
      date_of_birth: dob || null,
    };
    const res = await saved.create(input, consent);
    if (res.error) {
      setStatus(res.error.code === 'limit_reached' ? 'limit' : 'error');
      return;
    }
    if (tool) trackEvent('saved_profile_created', { tool, lang: toLang(uiLanguage) });
    setStatus('saved');
  };

  // Portal: result containers may use CSS transforms, which would trap a fixed overlay inside them.
  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-md p-2 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-profile-title"
        tabIndex={-1}
        dir={dir}
        lang={uiLanguage}
        className="bg-slate-900 rounded-2xl w-full max-w-md max-h-[92vh] overflow-y-auto border-2 border-purple-500/30 shadow-2xl outline-none"
      >
        <div className="flex items-center justify-between gap-3 p-4 border-b border-white/10">
          <h2 id="save-profile-title" className="text-lg font-bold text-white">
            {s.dialogTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white/10"
            aria-label={s.cancel}
          >
            <X className="w-5 h-5 text-white" aria-hidden="true" />
          </button>
        </div>

        {status === 'limit' ? (
          <div className="p-4 space-y-4">
            <LimitReachedMessage isPlus={saved.entitlements.isPlus} className="text-sm text-amber-200 leading-relaxed" linkClassName="text-white" />
            <button type="button" onClick={onClose} className="w-full min-h-[44px] rounded-xl bg-white/10 text-white font-semibold">
              {s.cancel}
            </button>
          </div>
        ) : status === 'saved' ? (
          <div className="p-4 space-y-4">
            <p role="status" className="text-sm text-emerald-300">{s.saved}</p>
            <button type="button" onClick={onClose} className="w-full min-h-[44px] rounded-xl bg-white/10 text-white font-semibold">
              {t.shareCard.close}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="p-4 space-y-3">
            {candidates.length > 1 && (
              <fieldset className="space-y-1">
                <legend className="text-sm text-slate-300 mb-1">{s.whichPerson}</legend>
                <div className="flex gap-2">
                  {candidates.map((c, i) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setPick(i)}
                      aria-pressed={pick === i}
                      className={`flex-1 min-h-[44px] px-3 rounded-lg text-sm font-semibold border ${
                        pick === i ? 'bg-purple-600 border-purple-400 text-white' : 'bg-slate-800 border-white/15 text-slate-200'
                      }`}
                    >
                      {c.key === 'person2' ? s.person2 : s.person1}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            <label className="block space-y-1">
              <span className="text-sm text-slate-300">{s.label}</span>
              <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60} required placeholder={s.labelPlaceholder} className={inputCls} />
            </label>

            <label className="block space-y-1">
              <span className="text-sm text-slate-300">{s.relationship}</span>
              <select value={relationship} onChange={(e) => setRelationship(e.target.value as Relationship | '')} className={inputCls}>
                <option value="">—</option>
                {RELATIONSHIPS.map((r) => (
                  <option key={r} value={r}>
                    {s.relationships[r]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-sm text-slate-300">{s.personName}</span>
              <input data-no-ar value={personName} onChange={(e) => setPersonName(e.target.value)} maxLength={120} dir="auto" className={inputCls} />
            </label>

            <label className="block space-y-1">
              <span className="text-sm text-slate-300">{s.motherName}</span>
              <input data-no-ar value={motherName} onChange={(e) => setMotherName(e.target.value)} maxLength={120} dir="auto" className={inputCls} />
            </label>

            <label className="block space-y-1">
              <span className="text-sm text-slate-300">{s.dateOfBirth}</span>
              <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className={inputCls} dir="ltr" />
            </label>

            <p className="text-xs text-slate-400 leading-relaxed">{s.whatIsStored}</p>

            <label className="flex items-start gap-3 min-h-[44px] text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 w-5 h-5 shrink-0 accent-purple-500"
                required
              />
              <span>{s.consent}</span>
            </label>

            {status === 'error' && <p role="alert" className="text-sm text-red-300">{s.error}</p>}

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={!canSave}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 disabled:opacity-50 text-white font-semibold"
              >
                {status === 'saving' ? s.saving : s.save}
              </button>
              <button type="button" onClick={onClose} className="flex-1 min-h-[44px] px-4 rounded-xl bg-white/10 text-white font-semibold">
                {s.cancel}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
