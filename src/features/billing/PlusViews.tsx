'use client';

/**
 * The /plus pages (EN/FR/AR/UR, all noindex): pricing, Checkout return
 * pages and the dossier download. Same look as the profile page and the
 * saved-profiles section (slate background, white rounded cards, indigo ->
 * purple buttons).
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Check, Crown, Download, Home } from 'lucide-react';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useAuth } from '@/src/contexts/AuthContext';
import { useEntitlements } from '@/src/hooks/useSavedProfiles';
import { AuthModal } from '@/src/components/AuthModal';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { fetchEntitlements } from '@/src/lib/entitlements';
import { trackEvent, toLang } from '@/src/lib/analytics';
import LanguageToggle from '@/src/components/LanguageToggle';
import AsrarLogo from '@/src/components/AsrarLogo';
import { DossierOffer, useDossierStrings } from '@/src/features/dossier/DossierOffer';
import { computeDossier, type AbjadSystemName, type DossierInput } from '@/src/features/dossier/compute';
import { loadPendingDossier, recallToken, rememberToken, savePendingDossier } from '@/src/features/dossier/pending';
import { DOSSIER_FILE_NAME, renderDossierPdf } from '@/src/features/dossier/render';
import type { DossierPaidContent } from '@/src/features/dossier/paidContent';
import {
  fetchDossierContent,
  formatPrice,
  listMyOrders,
  notifyEntitlementsChanged,
  openPortal,
  startCheckout,
  usePrices,
  type DossierProof,
  type OrderSummary,
  type UiLang,
} from './client';
import { plusHref } from './links';

export { plusHref };

function useUiLang(): { lang: UiLang; dir: 'rtl' | 'ltr' } {
  const { uiLanguage } = useLanguage();
  const lang = uiLanguage as UiLang;
  return { lang, dir: lang === 'ar' || lang === 'ur' ? 'rtl' : 'ltr' };
}

export function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  const { t } = useLanguage();
  const { lang, dir } = useUiLang();
  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 py-6 sm:py-10 px-4" dir={dir}>
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 sm:mb-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AsrarLogo size={40} variant="icon" element="aether" />
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
          <LanguageToggle />
          <Link
            href={lang === 'en' ? '/' : `/${lang}`}
            className="flex shrink-0 items-center gap-2 px-3 sm:px-4 py-2 min-h-[44px] min-w-[44px] justify-center rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <Home className="w-5 h-5" aria-hidden="true" />
            <span className="hidden sm:inline">{t.plus.home}</span>
          </Link>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

export const card = 'rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-5 sm:p-6';
export const primaryBtn =
  'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-60 text-white font-semibold shadow-sm shadow-indigo-500/20 transition active:scale-[0.99] text-sm sm:text-base';
const secondaryBtn =
  'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 font-semibold text-sm sm:text-base';

// ------------------------------------------------------------------ /plus
export function PlusPage() {
  const { t } = useLanguage();
  const { lang } = useUiLang();
  const p = t.plus;
  const { user } = useAuth();
  const { isPlus } = useEntitlements();
  const { prices, loading } = usePrices();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [orders, setOrders] = useState<OrderSummary[]>([]);

  useEffect(() => {
    if (!user) return setOrders([]);
    listMyOrders().then(setOrders);
  }, [user]);

  const subscribe = async (product: 'plus_monthly' | 'plus_annual') => {
    if (!user) return setAuthOpen(true);
    setBusy(product);
    setMessage(null);
    const r = await startCheckout(product, lang);
    if (!r.ok) {
      setBusy(null);
      setMessage(r.status === 503 ? p.unavailable : r.status === 409 ? p.youArePlus : p.error);
    }
  };

  const manage = async () => {
    setBusy('portal');
    const r = await openPortal(lang);
    if (!r.ok) {
      setBusy(null);
      setMessage(r.status === 404 ? p.noSubscription : p.error);
    }
  };

  const rows: [string, string, string][] = [
    [p.featureProfiles, p.profilesFree, p.profilesPlus],
    [p.featureWatermark, p.watermarkFree, p.watermarkPlus],
    [p.featurePdf, p.pdfFree, p.pdfPlus],
    [p.featureHisab, p.hisabFree, p.hisabPlus],
  ];
  const dateFmt = useMemo(() => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : lang === 'ur' ? 'ur-PK-u-nu-latn' : lang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'medium' }), [lang]);

  return (
    <Shell title={p.title}>
      <div className="space-y-6">
        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{p.intro}</p>

        {/* Free vs Plus */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800">
                <th className="py-3.5 px-3 sm:px-5 text-start font-semibold text-slate-500 dark:text-slate-400" />
                <th className="py-3.5 px-3 sm:px-5 text-start font-bold text-slate-900 dark:text-white">{p.free}</th>
                <th className="py-3.5 px-3 sm:px-5 text-start font-bold text-purple-700 dark:text-purple-300 bg-purple-50/45 dark:bg-purple-950/20">
                  <span className="inline-flex items-center gap-1.5">
                    <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {p.plus}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map(([f, a, b]) => (
                <tr key={f} className="align-top">
                  <th scope="row" className="py-3.5 px-3 sm:px-5 text-start font-semibold text-slate-900 dark:text-white">{f}</th>
                  <td className="py-3.5 px-3 sm:px-5 text-slate-600 dark:text-slate-300">{a}</td>
                  <td className="py-3.5 px-3 sm:px-5 text-slate-900 dark:text-white bg-purple-50/45 dark:bg-purple-950/20">
                    <span className="inline-flex items-start gap-2">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-purple-100/80 dark:bg-purple-900/40 shrink-0">
                        <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-purple-400" aria-hidden="true" />
                      </span>
                      {b}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Subscribe / manage: the plan cards stand on their own, the other states sit in a card */}
        <div className={!isPlus && !loading && prices && isSupabaseConfigured() ? 'space-y-3' : card}>
          {isPlus ? (
            <div className="space-y-3">
              <p className="font-semibold text-emerald-700 dark:text-emerald-300">{p.youArePlus}</p>
              <button type="button" onClick={manage} disabled={busy === 'portal'} className={secondaryBtn}>
                {busy === 'portal' ? p.redirecting : p.manage}
              </button>
            </div>
          ) : loading ? null : prices && isSupabaseConfigured() ? (
            <div className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-4">
                {(['plus_monthly', 'plus_annual'] as const).map((k) => (
                  <div key={k} className="rounded-2xl border border-purple-200/80 dark:border-purple-800/60 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col gap-4">
                    <div className="space-y-1.5">
                      <div className="text-sm font-semibold text-purple-700 dark:text-purple-300">{k === 'plus_monthly' ? p.monthly : p.annual}</div>
                      <div className="text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                        {(k === 'plus_monthly' ? p.perMonth : p.perYear).replace('{price}', formatPrice(prices[k], lang))}
                      </div>
                    </div>
                    <button type="button" onClick={() => subscribe(k)} disabled={!!busy} className={primaryBtn}>
                      {busy === k ? p.redirecting : user ? p.subscribe : p.signInToSubscribe}
                    </button>
                  </div>
                ))}
              </div>
              <p className="px-1 pt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-200">{p.autoRenewNote}</p>
              <p className="px-1 text-xs text-slate-500 dark:text-slate-400">{p.securePayment}</p>
            </div>
          ) : (
            <p className="text-sm text-slate-600 dark:text-slate-300">{p.unavailable}</p>
          )}
          {message && (
            <p role="alert" className="mt-3 text-sm text-amber-700 dark:text-amber-300">
              {message}
            </p>
          )}
        </div>

        {/* Classical ʿIlm al-Ḥisāb toolkit (Phase 1) */}
        <Link
          href={plusHref(lang, '/ilm-al-hisab')}
          className="flex items-center justify-between gap-3 rounded-2xl border border-purple-200/80 dark:border-purple-800/60 bg-white dark:bg-slate-900 p-5 shadow-sm hover:border-purple-300 dark:hover:border-purple-700 transition-colors"
        >
          <span className="min-w-0">
            <span className="block font-bold tracking-tight text-slate-900 dark:text-white">{p.featureHisab}</span>
            <span className="block text-sm text-slate-600 dark:text-slate-300">{p.hisabPlus}</span>
          </span>
          <span className="shrink-0 text-sm font-semibold text-purple-700 dark:text-purple-300">{p.hisabOpen}</span>
        </Link>

        {/* Name Comparison Dossier (PDF) */}
        <div className={card}>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white mb-1">{t.dossier.shortName}</h2>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">{t.dossier.title}</p>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 mb-4">{p.pdfSectionBody}</p>
          <DossierOffer />
          {prices && (
            <p className="mt-3 text-sm tabular-nums text-slate-700 dark:text-slate-200">
              {formatPrice(isPlus ? prices.pdf_compat_plus : prices.pdf_compat, lang)} · {isPlus ? t.dossier.plusPriceNote : t.dossier.plusDiscountHint}
            </p>
          )}
          {orders.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">{p.yourDossiers}</h3>
              <ul className="space-y-2">
                {orders.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/60 dark:border-slate-700/60 bg-slate-50 dark:bg-slate-800/60">
                    <span className="text-sm text-slate-700 dark:text-slate-200">{dateFmt.format(new Date(o.created_at))}</span>
                    {o.status === 'paid' ? (
                      <Link href={`${plusHref(lang, '/dossier')}?order=${o.id}`} className={secondaryBtn}>
                        <Download className="w-4 h-4" aria-hidden="true" />
                        {p.downloadAgain}
                      </Link>
                    ) : (
                      <span className="text-xs text-slate-500">{t.dossier.refunded}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      {authOpen && createPortal(<AuthModal isOpen onClose={() => setAuthOpen(false)} />, document.body)}
    </Shell>
  );
}

// ------------------------------------------------------------------ /plus/success
export function PlusSuccessPage() {
  const { t } = useLanguage();
  const { lang } = useUiLang();
  const p = t.plus;
  const { user, isLoading } = useAuth();
  const [state, setState] = useState<'checking' | 'active' | 'pending'>('checking');

  useEffect(() => {
    if (isLoading) return;
    let alive = true;
    let tries = 0;
    const tick = async () => {
      // The webhook usually lands within seconds of the redirect.
      const e = await fetchEntitlements(user?.id);
      if (!alive) return;
      if (e.isPlus) {
        setState('active');
        notifyEntitlementsChanged();
        const sid = new URLSearchParams(window.location.search).get('session_id') ?? 'plus';
        const key = `asrar.purchase.${sid}`;
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          trackEvent('purchase_complete', { product: 'plus', lang: toLang(lang) });
        }
        return;
      }
      if (++tries >= 10) return setState('pending');
      setTimeout(tick, 2000);
    };
    tick();
    return () => {
      alive = false;
    };
  }, [user, isLoading, lang]);

  return (
    <Shell title={p.successTitle}>
      <div className={`${card} space-y-4`}>
        <p role="status" className={state === 'active' ? 'font-semibold text-emerald-700 dark:text-emerald-300' : 'text-slate-700 dark:text-slate-200'}>
          {state === 'active' ? p.successActive : state === 'pending' ? p.successPending : p.successChecking}
        </p>
        <Link href={plusHref(lang)} className={primaryBtn}>
          {p.backToPlus}
        </Link>
      </div>
    </Shell>
  );
}

// ------------------------------------------------------------------ /plus/cancel
export function PlusCancelPage() {
  const { t } = useLanguage();
  const { lang } = useUiLang();
  return (
    <Shell title={t.plus.cancelTitle}>
      <div className={`${card} space-y-4`}>
        <p className="text-slate-700 dark:text-slate-200">{t.plus.cancelBody}</p>
        <Link href={plusHref(lang)} className={primaryBtn}>
          {t.plus.backToPlus}
        </Link>
      </div>
    </Shell>
  );
}

// ------------------------------------------------------------------ /plus/dossier
type DlState =
  | { kind: 'noOrder' }
  | { kind: 'needNames' }
  | { kind: 'verifying' }
  | { kind: 'ready'; content: DossierPaidContent }
  | { kind: 'preparing'; content: DossierPaidContent }
  | { kind: 'done'; content: DossierPaidContent }
  | { kind: 'error'; message: string };

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function DossierDownloadPage() {
  const { t } = useLanguage();
  const { lang } = useUiLang();
  const s = t.dossier;
  const strings = useDossierStrings();
  const [proof, setProof] = useState<{ proof: DossierProof; key: string } | null | undefined>(undefined);
  const [input, setInput] = useState<DossierInput | null>(null);
  const [draft, setDraft] = useState<{ a: string; b: string; system: AbjadSystemName }>({ a: '', b: '', system: 'Maghribi' });
  const [includeNames, setIncludeNames] = useState(true);
  const [state, setState] = useState<DlState>({ kind: 'verifying' });

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const sessionId = q.get('session_id');
    const orderId = q.get('order');
    if (sessionId) setProof({ proof: { sessionId }, key: sessionId });
    else if (orderId) setProof({ proof: { orderId }, key: orderId });
    else setProof(null);
    const pending = loadPendingDossier();
    if (pending) setInput(pending);
  }, []);

  const data = useMemo(() => (input ? computeDossier(input) : null), [input]);

  const errorFor = useCallback(
    (status: number) => (status === 403 ? s.refunded : status === 410 ? s.expired : status === 503 ? t.plus.unavailable : status === 401 ? s.expired : s.notPaid),
    [s, t.plus.unavailable],
  );

  // Verify the order and fetch the paid text as soon as the names are known.
  useEffect(() => {
    if (proof === undefined) return;
    if (proof === null) return setState({ kind: 'noOrder' });
    if (!data) return setState({ kind: 'needNames' });
    let alive = true;
    setState({ kind: 'verifying' });
    (async () => {
      const token = recallToken(proof.key);
      let r = token ? await fetchDossierContent({ token }, data.number, lang) : null;
      if (!r || !r.ok) r = await fetchDossierContent(proof.proof, data.number, lang);
      if (!alive) return;
      if (!r.ok) return setState({ kind: 'error', message: errorFor(r.status) });
      if (r.downloadToken) rememberToken(proof.key, r.downloadToken);
      const once = `asrar.purchase.${proof.key}`;
      if ('sessionId' in proof.proof && !sessionStorage.getItem(once)) {
        sessionStorage.setItem(once, '1');
        trackEvent('purchase_complete', { product: 'pdf_compat', lang: toLang(lang) });
      }
      setState({ kind: 'ready', content: r.content });
    })();
    return () => {
      alive = false;
    };
  }, [proof, data, lang, errorFor]);

  const download = async () => {
    if (!data || (state.kind !== 'ready' && state.kind !== 'done')) return;
    const content = state.content;
    setState({ kind: 'preparing', content });
    try {
      const blob = await renderDossierPdf({ lang, s: strings, data, content, sample: false, includeNames, date: new Date() });
      downloadBlob(blob, DOSSIER_FILE_NAME);
      setState({ kind: 'done', content });
    } catch {
      setState({ kind: 'error', message: t.plus.error });
    }
  };

  const submitNames = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.a.trim() || !draft.b.trim()) return;
    const next: DossierInput = { person1: { name: draft.a.trim(), arabicName: draft.a.trim() }, person2: { name: draft.b.trim(), arabicName: draft.b.trim() }, system: draft.system };
    savePendingDossier(next);
    setInput(next);
  };

  return (
    <Shell title={s.shortName}>
      <div className={`${card} space-y-4`}>
        <p className="text-sm font-semibold text-purple-700 dark:text-purple-300">{s.title}</p>

        {state.kind === 'noOrder' && (
          <>
            <p className="text-slate-700 dark:text-slate-200">{s.noOrder}</p>
            <Link href={plusHref(lang)} className={primaryBtn}>
              {t.plus.backToPlus}
            </Link>
          </>
        )}

        {state.kind === 'needNames' && (
          <form onSubmit={submitNames} className="space-y-3">
            <p className="text-slate-700 dark:text-slate-200">{s.enterNames}</p>
            {(['a', 'b'] as const).map((k, i) => (
              <label key={k} className="block">
                <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">{i === 0 ? s.name1 : s.name2}</span>
                <input
                  dir="rtl"
                  lang="ar"
                  required
                  maxLength={80}
                  value={draft[k]}
                  onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-lg"
                  data-no-ar
                />
              </label>
            ))}
            <label className="block">
              <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">{s.abjadOrder}</span>
              <select
                value={draft.system}
                onChange={(e) => setDraft({ ...draft, system: e.target.value as AbjadSystemName })}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                <option value="Maghribi">{s.maghribi}</option>
                <option value="Mashriqi">{s.mashriqi}</option>
              </select>
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">{s.namesStayHere}</p>
            <button type="submit" className={primaryBtn}>
              {s.download}
            </button>
          </form>
        )}

        {state.kind === 'verifying' && <p role="status" className="text-slate-700 dark:text-slate-200">{s.verifying}</p>}

        {(state.kind === 'ready' || state.kind === 'preparing' || state.kind === 'done') && data && (
          <div className="space-y-4">
            <p className="text-slate-900 dark:text-white font-semibold" data-no-ar dir="auto">
              {data.person1.arabic} · {data.person2.arabic}
            </p>
            <label className="flex items-center gap-3 min-h-[44px] text-sm text-slate-800 dark:text-slate-100 cursor-pointer">
              <input type="checkbox" checked={includeNames} onChange={(e) => setIncludeNames(e.target.checked)} className="w-5 h-5 shrink-0 accent-purple-600" />
              <span>{s.includeNames}</span>
            </label>
            <button type="button" onClick={download} disabled={state.kind === 'preparing'} className={primaryBtn}>
              <Download className="w-5 h-5" aria-hidden="true" />
              {state.kind === 'preparing' ? s.preparing : s.download}
            </button>
            {state.kind === 'done' && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">{s.ready}</p>}
            <p className="text-xs text-slate-500 dark:text-slate-400">{s.namesStayHere}</p>
          </div>
        )}

        {state.kind === 'error' && (
          <>
            <p role="alert" className="text-amber-700 dark:text-amber-300">{state.message}</p>
            <Link href={plusHref(lang)} className={secondaryBtn}>
              {t.plus.backToPlus}
            </Link>
          </>
        )}

        <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">{s.disclaimer}</p>
      </div>
    </Shell>
  );
}
