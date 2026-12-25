'use client';

/**
 * "Preview the full dossier" button + preview dialog (Name Comparison Dossier (PDF)).
 * Shown on the Name Comparison (Abjad) result only, never on the
 * birth-date result, and on /plus.
 *
 * The preview is drawn in the browser with SAMPLE names and the paid
 * sections hidden, so the buyer sees exactly what they get before paying.
 * Buying keeps the two names in this tab (sessionStorage) for after
 * Checkout; only the product, language and Abjad order go to the server.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Lock, X } from 'lucide-react';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useEntitlements } from '@/src/hooks/useSavedProfiles';
import { trackEvent, toLang } from '@/src/lib/analytics';
import { formatPrice, startCheckout, usePrices, type UiLang } from '@/src/features/billing/client';
import { SAMPLE_INPUT, computeDossier, type DossierInput } from './compute';
import { clearPendingDossier, savePendingDossier } from './pending';
import { renderDossierPreview, type DossierStrings } from './render';

/** Public page strings from the dictionary (+ the reviewed card label). */
export function useDossierStrings(): DossierStrings {
  const { t } = useLanguage();
  return useMemo(() => ({ ...t.dossier, soulNumber: t.shareCard.soulNumber }), [t]);
}

interface Props {
  /** The compared names (Name Comparison result). Omitted on /plus: the names are entered after payment. */
  input?: DossierInput;
  className?: string;
}

export function DossierOffer({ input, className = '' }: Props) {
  const { uiLanguage, t } = useLanguage();
  const lang = uiLanguage as UiLang;
  const dir = lang === 'ar' || lang === 'ur' ? 'rtl' : 'ltr';
  const s = t.dossier;
  const strings = useDossierStrings();
  const { isPlus } = useEntitlements();
  const { prices, loading } = usePrices();
  const [open, setOpen] = useState(false);
  const [pages, setPages] = useState<string[] | null>(null);
  const [status, setStatus] = useState<'idle' | 'redirecting' | 'error'>('idle');
  const dialogRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setPages(null);
    trackEvent('pdf_preview_open', { lang: toLang(lang) });
    renderDossierPreview({ lang, s: strings, data: computeDossier(SAMPLE_INPUT), content: null, sample: true, includeNames: true, date: new Date() })
      .then((p) => alive && setPages(p))
      .catch(() => alive && setPages([]));
    return () => {
      alive = false;
    };
  }, [open, lang, strings]);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      buttonRef.current?.focus();
    };
  }, [open]);

  const price = prices ? (isPlus ? prices.pdf_compat_plus : prices.pdf_compat) : null;

  const buy = async () => {
    setStatus('redirecting');
    if (input) savePendingDossier(input);
    else clearPendingDossier();
    const r = await startCheckout('pdf_compat', lang, input?.system);
    if (!r.ok) setStatus('error');
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-white/10 dark:hover:bg-white/15 border border-purple-300/60 dark:border-purple-400/40 text-purple-900 dark:text-white font-semibold shadow-sm transition-colors text-sm sm:text-base ${className}`}
      >
        <BookOpen className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>{s.previewButton}</span>
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-md p-2 sm:p-4"
            onClick={(e) => e.target === e.currentTarget && setOpen(false)}
          >
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="dossier-preview-title"
              tabIndex={-1}
              dir={dir}
              lang={lang}
              className="bg-slate-900 rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto border border-purple-500/25 shadow-2xl outline-none"
            >
              <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 border-b border-white/10">
                <h2 id="dossier-preview-title" className="text-lg font-bold text-white">
                  {s.previewTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white/10"
                  aria-label={t.shareCard.close}
                >
                  <X className="w-5 h-5 text-white" aria-hidden="true" />
                </button>
              </div>

              <div className="p-4 sm:p-6 space-y-4">
                <p className="text-sm font-semibold text-purple-200">{s.title}</p>
                <p className="text-xs text-amber-200 leading-relaxed">{s.sampleNote}</p>

                <div className="-mx-4 sm:-mx-6 flex gap-3 overflow-x-auto overscroll-x-contain snap-x snap-mandatory scroll-px-4 sm:scroll-px-6 px-4 sm:px-6 pb-2" aria-label={s.previewTitle}>
                  {pages === null ? (
                    <div className="w-full aspect-[1240/1754] max-h-[50vh] rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center text-sm text-slate-300">
                      {s.preparing}
                    </div>
                  ) : (
                    pages.map((src, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={src}
                        alt={`${s.previewTitle} ${i + 1}/${pages.length}`}
                        className="snap-center shrink-0 w-[78%] sm:w-[60%] rounded-lg border border-white/10 bg-white"
                      />
                    ))
                  )}
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white mb-1.5">{s.contentsTitle}</h3>
                  <ul className="list-disc ps-5 space-y-0.5 text-sm text-slate-200 leading-snug">
                    {Object.values(s.contents).map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>

                <p className="text-xs font-semibold text-amber-200">{s.disclaimer}</p>

                {price ? (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={buy}
                      disabled={status === 'redirecting'}
                      className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-60 text-white font-semibold"
                    >
                      <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{status === 'redirecting' ? t.plus.redirecting : s.buy.replace('{price}', formatPrice(price, lang))}</span>
                    </button>
                    <p className="text-xs text-slate-400">{isPlus ? s.plusPriceNote : s.plusDiscountHint}</p>
                    <p className="text-xs text-slate-400">{t.plus.securePayment}</p>
                    {status === 'error' && (
                      <p role="alert" className="text-sm text-red-300">
                        {t.plus.error}
                      </p>
                    )}
                  </div>
                ) : (
                  !loading && <p className="text-xs text-slate-400">{t.plus.unavailable}</p>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
