'use client';

/**
 * "Send to WhatsApp" reflection-card button + preview dialog.
 *
 * The PNG is drawn in the browser (render.ts); nothing about the result is
 * sent anywhere until the user picks a target in their own share sheet.
 * - Mobile with file sharing: navigator.share({ files: [png] }) opens the
 *   system picker (WhatsApp, etc.) with the image.
 * - Otherwise: the PNG is downloaded and wa.me opens with the short link.
 * The link and QR are the tool page + UTM only (links.ts).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, MessageCircle, Share2, X } from 'lucide-react';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { trackEvent, toLang, type Tool } from '@/src/lib/analytics';
import { loadUiCatalog } from '@/src/components/i18n/ArabicDomTranslator';
import { useEntitlements } from '@/src/hooks/useSavedProfiles';
import type { CardContext, NameOption, Translate } from './mappers';
import { renderShareCardPng } from './render';
import type { ShareCardData, ShareCardLang } from './types';

export interface ShareCardActionsProps {
  /** Analytics tool id (same values as the card tool). */
  tool: Extract<Tool, 'burj' | 'compatibility' | 'planet_of_the_day' | 'manazil'>;
  /** Builds the card from the current result. Must not read any mother's name. */
  build: (ctx: CardContext, opts: NameOption) => ShareCardData;
  /** Offer the "show my first name" toggle (only when the result has the user's own name). */
  allowFirstName?: boolean;
  className?: string;
}

const FILE_NAME = 'asrar-reflection-card.png';

function canShareFiles(file: File): boolean {
  try {
    return typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

function downloadBlob(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = FILE_NAME;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function ShareCardActions({ tool, build, allowFirstName = false, className = '' }: ShareCardActionsProps) {
  const { uiLanguage, t } = useLanguage();
  const lang = uiLanguage as ShareCardLang;
  const dir = lang === 'ar' || lang === 'ur' ? 'rtl' : 'ltr';
  const s = t.shareCard;
  const { showWatermark } = useEntitlements();

  const [open, setOpen] = useState(false);
  const [showFirstName, setShowFirstName] = useState(false);
  const [tr, setTr] = useState<Translate | undefined>(undefined);
  const [catalogReady, setCatalogReady] = useState(lang === 'en' || lang === 'fr');
  const [blob, setBlob] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [card, setCard] = useState<ShareCardData | null>(null);
  const [status, setStatus] = useState<'idle' | 'busy' | 'error' | 'saved'>('idle');
  const dialogRef = useRef<HTMLDivElement>(null);
  // Parents usually pass an inline function; keep the latest one without redrawing on every parent render.
  const buildRef = useRef(build);
  buildRef.current = build;
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Arabic/Urdu result texts come from the reviewed UI catalog.
  useEffect(() => {
    if (lang !== 'ar' && lang !== 'ur') {
      setTr(undefined);
      setCatalogReady(true);
      return;
    }
    let alive = true;
    setCatalogReady(false);
    loadUiCatalog(lang).then((cat) => {
      if (!alive) return;
      setTr(() => (en: string) => cat.get(en));
      setCatalogReady(true);
    });
    return () => {
      alive = false;
    };
  }, [lang]);

  const ctx: CardContext = useMemo(() => ({ lang, strings: s, tr, showWatermark, source: 'whatsapp' }), [lang, s, tr, showWatermark]);

  // (Re)draw the card whenever the dialog is open and an input changes.
  useEffect(() => {
    if (!open || !catalogReady) return;
    let alive = true;
    setStatus('busy');
    setBlob(null);
    const data = buildRef.current(ctx, { showFirstName: allowFirstName && showFirstName });
    renderShareCardPng(data)
      .then((b) => {
        if (!alive) return;
        setCard(data);
        setBlob(b);
        // data: URL, not blob: — the site's CSP allows `img-src data:` but not blob:.
        return blobToDataUrl(b).then((url) => {
          if (!alive) return;
          setPreview(url);
          setStatus('idle');
          trackEvent('share_card_created', { tool, lang: toLang(lang) });
        });
      })
      .catch(() => alive && setStatus('error'));
    return () => {
      alive = false;
    };
  }, [open, catalogReady, ctx, allowFirstName, showFirstName, tool, lang]);

  // Escape closes; focus moves into the dialog and back to the button.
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

  const sendToWhatsApp = useCallback(async () => {
    if (!blob || !card) return;
    const file = new File([blob], FILE_NAME, { type: 'image/png' });
    const text = `${s.whatsappText} ${card.url}`;
    if (canShareFiles(file)) {
      trackEvent('share_click', { tool, method: 'native' });
      try {
        await navigator.share({ files: [file], text });
      } catch {
        /* cancelled */
      }
      return;
    }
    trackEvent('share_click', { tool, method: 'whatsapp' });
    downloadBlob(blob);
    setStatus('saved');
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  }, [blob, card, s.whatsappText, tool]);

  const saveImage = useCallback(() => {
    if (!blob) return;
    trackEvent('share_click', { tool, method: 'save_image' });
    downloadBlob(blob);
    setStatus('saved');
  }, [blob, tool]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold shadow-lg transition-colors text-sm sm:text-base ${className}`}
      >
        <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>{s.sendWhatsApp}</span>
      </button>

      {/* Portal: some result containers use CSS transforms, which would trap a fixed overlay inside them. */}
      {open && createPortal(
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-md p-2 sm:p-4"
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-card-title"
            tabIndex={-1}
            dir={dir}
            lang={lang}
            className="bg-slate-900 rounded-2xl w-full max-w-md max-h-[92vh] overflow-y-auto border-2 border-purple-500/30 shadow-2xl outline-none"
          >
            <div className="flex items-center justify-between gap-3 p-4 border-b border-white/10">
              <h2 id="share-card-title" className="text-lg font-bold text-white">
                {s.previewTitle}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white/10"
                aria-label={s.close}
              >
                <X className="w-5 h-5 text-white" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              <div className="relative w-full aspect-[4/5] rounded-xl overflow-hidden bg-slate-800 border border-white/10">
                {preview && status !== 'busy' ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt={s.previewAlt} className="w-full h-full object-contain" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-300 p-4 text-center">
                    {status === 'error' ? s.error : s.preparing}
                  </div>
                )}
              </div>

              {allowFirstName && (
                <label className="flex items-center gap-3 min-h-[44px] text-sm text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showFirstName}
                    onChange={(e) => setShowFirstName(e.target.checked)}
                    className="w-5 h-5 shrink-0 accent-emerald-500"
                  />
                  <span>{s.showFirstName}</span>
                </label>
              )}

              <p className="text-xs text-slate-400 leading-relaxed">{s.privacyNote}</p>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={sendToWhatsApp}
                  disabled={!blob}
                  className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 text-white font-semibold"
                >
                  <Share2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{s.sendWhatsApp}</span>
                </button>
                <button
                  type="button"
                  onClick={saveImage}
                  disabled={!blob}
                  className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-50 text-white font-semibold border border-white/15"
                >
                  <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{s.saveImage}</span>
                </button>
              </div>

              {status === 'saved' && (
                <p role="status" className="text-sm text-emerald-300">
                  {s.savedHint}
                </p>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
