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

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  const { t } = useLanguage();
  const { lang, dir } = useUiLang();
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 py-8 px-4" dir={dir}>
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AsrarLogo size={40} variant="icon" element="aether" mono={true} />
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{title}</h1>
          </div>
          <Link
            href={lang === 'en' ? '/' : `/${lang}`}
            className="flex items-center gap-2 px-4 py-2 min-h-[44px] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            <Home className="w-5 h-5" aria-hidden="true" />
            <span className="hidden sm:inline">{t.plus.home}</span>
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}

const card = 'bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 p-5 sm:p-6';
const primaryBtn =
  'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-60 text-white font-semibold shadow-lg transition-colors text-sm sm:text-base';
const secondaryBtn =
  'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700 font-semibold text-sm sm:text-base';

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
  ];
  const dateFmt = useMemo(() => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : lang === 'ur' ? 'ur-PK-u-nu-latn' : lang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'medium' }), [lang]);

  return (
    <Shell title={p.title}>
      <div className="space-y-6">
        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{p.intro}</p>

        {/* Free vs Plus */}
        <div className={card}>
          <table className="w-full text-sm sm:text-base">
            <thead>
              <tr className="text-start">
                <th className="py-2 pe-2 text-start font-semibold text-gray-500 dark:text-gray-400" />
                <th className="py-2 px-2 text-start font-bold text-gray-900 dark:text-white">{p.free}</th>
                <th className="py-2 ps-2 text-start font-bold text-purple-700 dark:text-purple-300">
                  <span className="inline-flex items-center gap-1">
                    <Crown className="w-4 h-4" aria-hidden="true" />
                    {p.plus}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([f, a, b]) => (
                <tr key={f} className="border-t border-gray-100 dark:border-gray-700 align-top">
                  <th scope="row" className="py-3 pe-2 text-start font-semibold text-gray-900 dark:text-white">{f}</th>
                  <td className="py-3 px-2 text-gray-600 dark:text-gray-300">{a}</td>
                  <td className="py-3 ps-2 text-gray-900 dark:text-white">
                    <span className="inline-flex items-start gap-1">
                      <Check className="w-4 h-4 mt-1 text-emerald-600 shrink-0" aria-hidden="true" />
                      {b}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Subscribe / manage */}
        <div className={card}>
          {isPlus ? (
            <div className="space-y-3">
              <p className="font-semibold text-emerald-700 dark:text-emerald-300">{p.youArePlus}</p>
              <button type="button" onClick={manage} disabled={busy === 'portal'} className={secondaryBtn}>
                {busy === 'portal' ? p.redirecting : p.manage}
              </button>
            </div>
          ) : loading ? null : prices && isSupabaseConfigured() ? (
            <div className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                {(['plus_monthly', 'plus_annual'] as const).map((k) => (
                  <div key={k} className="rounded-xl border border-purple-200 dark:border-purple-800 p-4 flex flex-col gap-3">
                    <div>
                      <div className="text-sm font-semibold text-purple-700 dark:text-purple-300">{k === 'plus_monthly' ? p.monthly : p.annual}</div>
                      <div className="text-xl font-bold text-gray-900 dark:text-white">
                        {(k === 'plus_monthly' ? p.perMonth : p.perYear).replace('{price}', formatPrice(prices[k], lang))}
                      </div>
                    </div>
                    <button type="button" onClick={() => subscribe(k)} disabled={!!busy} className={primaryBtn}>
                      {busy === k ? p.redirecting : user ? p.subscribe : p.signInToSubscribe}
                    </button>
                  </div>
                ))}
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-200">{p.autoRenewNote}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{p.securePayment}</p>
            </div>
          ) : (
            <p className="text-sm text-gray-600 dark:text-gray-300">{p.unavailable}</p>
          )}
          {message && (
            <p role="alert" className="mt-3 text-sm text-amber-700 dark:text-amber-300">
              {message}
            </p>
          )}
        </div>

        {/* Name Comparison Dossier (PDF) */}
        <div className={card}>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-1">{t.dossier.shortName}</h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-1">{t.dossier.title}</p>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">{p.pdfSectionBody}</p>
          <DossierOffer className="!bg-indigo-50 dark:!bg-white/10" />
          {prices && (
            <p className="mt-3 text-sm text-gray-700 dark:text-gray-200">
              {formatPrice(isPlus ? prices.pdf_compat_plus : prices.pdf_compat, lang)} · {isPlus ? t.dossier.plusPriceNote : t.dossier.plusDiscountHint}
            </p>
          )}
          {orders.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-2">{p.yourDossiers}</h3>
              <ul className="space-y-2">
                {orders.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <span className="text-sm text-gray-700 dark:text-gray-200">{dateFmt.format(new Date(o.created_at))}</span>
                    {o.status === 'paid' ? (
                      <Link href={`${plusHref(lang, '/dossier')}?order=${o.id}`} className={secondaryBtn}>
                        <Download className="w-4 h-4" aria-hidden="true" />
                        {p.downloadAgain}
                      </Link>
                    ) : (
                      <span className="text-xs text-gray-500">{t.dossier.refunded}</span>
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
        <p role="status" className={state === 'active' ? 'font-semibold text-emerald-700 dark:text-emerald-300' : 'text-gray-700 dark:text-gray-200'}>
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
        <p className="text-gray-700 dark:text-gray-200">{t.plus.cancelBody}</p>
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
            <p className="text-gray-700 dark:text-gray-200">{s.noOrder}</p>
            <Link href={plusHref(lang)} className={primaryBtn}>
              {t.plus.backToPlus}
            </Link>
          </>
        )}

        {state.kind === 'needNames' && (
          <form onSubmit={submitNames} className="space-y-3">
            <p className="text-gray-700 dark:text-gray-200">{s.enterNames}</p>
            {(['a', 'b'] as const).map((k, i) => (
              <label key={k} className="block">
                <span className="block text-sm font-semibold text-gray-800 dark:text-gray-100 mb-1">{i === 0 ? s.name1 : s.name2}</span>
                <input
                  dir="rtl"
                  lang="ar"
                  required
                  maxLength={80}
                  value={draft[k]}
                  onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-lg"
                  data-no-ar
                />
              </label>
            ))}
            <label className="block">
              <span className="block text-sm font-semibold text-gray-800 dark:text-gray-100 mb-1">{s.abjadOrder}</span>
              <select
                value={draft.system}
                onChange={(e) => setDraft({ ...draft, system: e.target.value as AbjadSystemName })}
                className="w-full min-h-[44px] px-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
              >
                <option value="Maghribi">{s.maghribi}</option>
                <option value="Mashriqi">{s.mashriqi}</option>
              </select>
            </label>
            <p className="text-xs text-gray-500 dark:text-gray-400">{s.namesStayHere}</p>
            <button type="submit" className={primaryBtn}>
              {s.download}
            </button>
          </form>
        )}

        {state.kind === 'verifying' && <p role="status" className="text-gray-700 dark:text-gray-200">{s.verifying}</p>}

        {(state.kind === 'ready' || state.kind === 'preparing' || state.kind === 'done') && data && (
          <div className="space-y-4">
            <p className="text-gray-900 dark:text-white font-semibold" data-no-ar dir="auto">
              {data.person1.arabic} · {data.person2.arabic}
            </p>
            <label className="flex items-center gap-3 min-h-[44px] text-sm text-gray-800 dark:text-gray-100 cursor-pointer">
              <input type="checkbox" checked={includeNames} onChange={(e) => setIncludeNames(e.target.checked)} className="w-5 h-5 shrink-0 accent-purple-600" />
              <span>{s.includeNames}</span>
            </label>
            <button type="button" onClick={download} disabled={state.kind === 'preparing'} className={primaryBtn}>
              <Download className="w-5 h-5" aria-hidden="true" />
              {state.kind === 'preparing' ? s.preparing : s.download}
            </button>
            {state.kind === 'done' && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">{s.ready}</p>}
            <p className="text-xs text-gray-500 dark:text-gray-400">{s.namesStayHere}</p>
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
