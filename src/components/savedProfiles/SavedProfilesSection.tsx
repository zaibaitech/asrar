'use client';

/**
 * "Saved profiles" on /profile: list, add, delete one, delete all, export JSON.
 * Same card styling as ProfileView.
 */
import React, { useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { LimitReachedMessage } from './LimitReachedMessage';
import { useSavedProfiles } from '@/src/hooks/useSavedProfiles';
import { SaveProfileDialog } from './SaveProfileDialog';

export default function SavedProfilesSection() {
  const { t, uiLanguage } = useLanguage();
  const s = t.savedProfiles;
  const saved = useSavedProfiles();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(false);

  if (!saved.isSignedIn) return null;

  const fill = (tpl: string, v: Record<string, number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

  const onDelete = async (id: string) => {
    if (!window.confirm(s.deleteConfirm)) return;
    const res = await saved.remove(id);
    setError(Boolean(res.error));
  };
  const onDeleteAll = async () => {
    if (!window.confirm(s.deleteAllConfirm)) return;
    const res = await saved.removeAll();
    setError(Boolean(res.error));
  };

  return (
    <section
      aria-labelledby="saved-profiles-title"
      className="max-w-2xl mx-auto mt-6 p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg"
      dir={uiLanguage === 'ar' || uiLanguage === 'ur' ? 'rtl' : 'ltr'}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <h2 id="saved-profiles-title" className="text-lg font-semibold text-gray-900 dark:text-white">
          {s.sectionTitle}
        </h2>
        {saved.isConfigured && (
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {fill(s.usage, { used: saved.profiles.length, limit: saved.limit })}
          </span>
        )}
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{s.sectionIntro}</p>

      {!saved.isConfigured ? (
        <p className="text-sm text-amber-700 dark:text-amber-300">{s.notConfigured}</p>
      ) : (
        <>
          {saved.profiles.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">{saved.isLoading ? t.common.loading : s.empty}</p>
          ) : (
            <ul className="space-y-3 mb-4">
              {saved.profiles.map((p) => (
                <li key={p.id} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-gray-900 dark:text-white">
                      <span data-no-ar>{p.label}</span>
                      {p.relationship && (
                        <span className="ms-2 text-xs font-normal text-gray-500 dark:text-gray-400">{s.relationships[p.relationship]}</span>
                      )}
                    </div>
                    <dl className="mt-1 text-sm text-gray-600 dark:text-gray-300 space-y-0.5">
                      {p.person_name && (
                        <div>
                          <dt className="inline">{s.personName}: </dt>
                          <dd className="inline" data-no-ar dir="auto">{p.person_name}</dd>
                        </div>
                      )}
                      {p.mother_name && (
                        <div>
                          <dt className="inline">{s.motherName}: </dt>
                          <dd className="inline" data-no-ar dir="auto">{p.mother_name}</dd>
                        </div>
                      )}
                      {p.date_of_birth && (
                        <div>
                          <dt className="inline">{s.dateOfBirth}: </dt>
                          <dd className="inline" dir="ltr">{p.date_of_birth}</dd>
                        </div>
                      )}
                    </dl>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDelete(p.id)}
                    className="shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                    aria-label={s.delete}
                    title={s.delete}
                  >
                    <Trash2 className="w-5 h-5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400 mb-3">{s.error}</p>}
          {saved.atLimit && saved.profiles.length > 0 && (
            <LimitReachedMessage isPlus={saved.entitlements.isPlus} className="text-sm text-amber-700 dark:text-amber-300 mb-3" />
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAdding(true)}
              disabled={saved.atLimit}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 disabled:opacity-50 transition-all"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {s.saveThis}
            </button>
            {saved.profiles.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={saved.exportJson}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {s.exportJson}
                </button>
                <button
                  type="button"
                  onClick={onDeleteAll}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-red-300 dark:border-red-700 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  {s.deleteAll}
                </button>
              </>
            )}
          </div>
        </>
      )}

      <SaveProfileDialog open={adding} onClose={() => setAdding(false)} saved={saved} />
    </section>
  );
}
