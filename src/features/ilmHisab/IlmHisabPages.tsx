'use client';

/**
 * Asrār Plus — classical ʿIlm al-Ḥisāb toolkit (Phase 1): hub page and the
 * three calculator pages. Plus members get the full calculator; everyone
 * else sees a locked preview built from sample names, with the free
 * step-by-step breakdown and a link to /plus.
 *
 * Privacy: names, intentions and matters stay in component state (never in
 * URLs or analytics); every text input carries data-clarity-mask.
 */
import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Crown, Info, Lock, Scale, Sparkles } from 'lucide-react';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useAbjad } from '@/src/contexts/AbjadContext';
import { useEntitlements } from '@/src/hooks/useSavedProfiles';
import { plusHref } from '@/src/features/billing/links';
import { Shell, card, primaryBtn } from '@/src/features/billing/PlusViews';
import { NameField } from '@/src/features/calculator/components/NameField';
import type { CalculatorLocale } from '@/src/features/calculator/i18n';
import { AbjadSystemSelector } from '@/src/components/AbjadSystemSelector';
import { trackEvent, type Lang } from '@/src/lib/analytics';
import { getLocalToday } from '@/src/lib/localDate';
import { CalculationTrace } from './CalculationTrace';
import { SurahText } from './SurahText';
import {
  INTENTION_CHIPS,
  MATTER_TYPES,
  ghalibWalMaghlub,
  greatestName,
  surahForNeed,
  type MatterType,
} from './calculators';
import { hijriDayNow, hijriDayOfMonth, parseLocalDate } from './hijriDay';
import { fill, hisabStrings, type HisabStrings } from './i18n';

export const HISAB_BASE = '/ilm-al-hisab';
export const HISAB_TOOLS = [
  { slug: 'greatest-name', key: 'greatest' as const, icon: Sparkles },
  { slug: 'surah-for-need', key: 'surah' as const, icon: BookOpen },
  { slug: 'ghalib-wal-maghlub', key: 'ghalib' as const, icon: Scale },
];

const SAMPLE = { name: 'محمد', mother: 'فاطمة', intention: 'الزواج', matter: 'العمل' } as const;

function useHisab() {
  const { uiLanguage } = useLanguage();
  const lang = uiLanguage;
  const s = hisabStrings(lang);
  const calcLocale: CalculatorLocale = lang === 'ur' ? 'en' : (lang as CalculatorLocale);
  const dir: 'rtl' | 'ltr' = lang === 'ar' || lang === 'ur' ? 'rtl' : 'ltr';
  return { lang, s, calcLocale, dir };
}

// ------------------------------------------------------------------ shared pieces

/** Non-dismissible disclaimer, in the calm slate banner style with the amber icon. */
function Disclaimer({ text }: { text: string }) {
  return (
    <div role="note" className="flex items-start gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 px-3 py-2.5">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">{text}</p>
    </div>
  );
}

function BackToToolkit({ lang, s }: { lang: string; s: HisabStrings }) {
  return (
    <Link
      href={plusHref(lang, HISAB_BASE)}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
    >
      <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
      {s.backToToolkit}
    </Link>
  );
}

function PlusBadge({ s }: { s: HisabStrings }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-purple-100/80 px-2 py-0.5 text-xs font-semibold text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
      <Crown className="h-3.5 w-3.5" aria-hidden="true" />
      {s.plusBadge}
    </span>
  );
}

function LockedCard({ lang, s }: { lang: string; s: HisabStrings }) {
  return (
    <div className="rounded-2xl border border-purple-200/80 dark:border-purple-800/60 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
      <div className="flex items-center gap-2">
        <Lock className="h-4 w-4 text-purple-600 dark:text-purple-300" aria-hidden="true" />
        <h2 className="font-bold text-slate-900 dark:text-white">{s.lockedTitle}</h2>
      </div>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{s.lockedBody}</p>
      <Link href={plusHref(lang)} className={`${primaryBtn} w-full sm:w-auto`}>
        <Crown className="h-4 w-4" aria-hidden="true" />
        {s.unlock}
      </Link>
    </div>
  );
}

function ResultCard({ s, sample, children }: { s: HisabStrings; sample?: boolean; children: ReactNode }) {
  return (
    <section className={`${card} space-y-4`} aria-live="polite">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-slate-500 dark:text-slate-400">{s.leadIn}</p>
        {sample ? (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {s.sample}
          </span>
        ) : null}
      </div>
      {children}
      {sample ? <p className="text-xs text-slate-500 dark:text-slate-400">{s.sampleNote}</p> : null}
    </section>
  );
}

function ToolPage({
  tool,
  children,
}: {
  tool: 'greatest' | 'surah' | 'ghalib';
  children: (ctx: ReturnType<typeof useHisab> & { isPlus: boolean }) => ReactNode;
}) {
  const ctx = useHisab();
  const { isPlus } = useEntitlements();
  const t = ctx.s[tool];
  return (
    <Shell title={t.title}>
      <div className="space-y-5" dir={ctx.dir}>
        <BackToToolkit lang={ctx.lang} s={ctx.s} />
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {t.subtitle ? (
              <p className="text-sm font-semibold text-purple-700 dark:text-purple-300">{t.subtitle}</p>
            ) : null}
            <PlusBadge s={ctx.s} />
          </div>
          <p className="leading-relaxed text-slate-700 dark:text-slate-300">{t.description}</p>
        </div>
        <Disclaimer text={ctx.s.disclaimer} />
        <AbjadSystemSelector compact />
        {children({ ...ctx, isPlus })}
      </div>
    </Shell>
  );
}

function Form({ children, onSubmit, s }: { children: ReactNode; onSubmit: () => void; s: HisabStrings }) {
  return (
    <form
      className={`${card} space-y-4`}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      {children}
      <button type="submit" className={`${primaryBtn} w-full`}>
        {s.calculate}
      </button>
    </form>
  );
}

const nfmt = (lang: string, n: number) => new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US').format(n);

// ------------------------------------------------------------------ hub

export function IlmHisabHubPage() {
  const { lang, s, dir } = useHisab();
  return (
    <Shell title={s.toolkit}>
      <div className="space-y-5" dir={dir}>
        <p className="leading-relaxed text-slate-700 dark:text-slate-300">{s.hubIntro}</p>
        <Disclaimer text={s.disclaimer} />
        <ul className="space-y-3">
          {HISAB_TOOLS.map(({ slug, key, icon: Icon }) => (
            <li key={slug}>
              <Link
                href={plusHref(lang, `${HISAB_BASE}/${slug}`)}
                className="flex items-start gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm transition-colors hover:border-purple-300 dark:hover:border-purple-700"
              >
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{s[key].title}</span>
                    <PlusBadge s={s} />
                  </span>
                  {s[key].subtitle ? (
                    <span className="block text-sm font-medium text-purple-700 dark:text-purple-300">{s[key].subtitle}</span>
                  ) : null}
                  <span className="block text-sm leading-relaxed text-slate-600 dark:text-slate-300">{s[key].description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Shell>
  );
}

// ------------------------------------------------------------------ 4.1 Greatest Name

function GreatestNameResultView({ name, mother, lang, s, sample }: { name: string; mother: string; lang: string; s: HisabStrings; sample?: boolean }) {
  const { abjad } = useAbjad();
  const r = useMemo(() => greatestName(name, mother, abjad), [name, mother, abjad]);
  return (
    <ResultCard s={s} sample={sample}>
      <div className="space-y-1 text-center">
        <p className="text-xs font-semibold uppercase tracking-wide text-purple-700 dark:text-purple-300">{fill(s.greatest.position, { n: r.position })}</p>
        <p className="font-arabic text-3xl font-bold text-slate-900 dark:text-white" lang="ar" dir="rtl" data-no-ar>
          {r.name.arabic}
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-300" data-no-ar>{r.name.transliteration}</p>
        {lang === 'en' || lang === 'fr' ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">{r.name.translation[lang]}</p>
        ) : null}
      </div>
      <div className="rounded-xl bg-purple-50/60 dark:bg-purple-950/20 p-3 text-center">
        <p className="text-sm text-slate-600 dark:text-slate-300">{s.greatest.recitation}</p>
        <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{nfmt(lang, r.recitationCount)}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{s.greatest.recitationNote}</p>
      </div>
      <CalculationTrace trace={r.trace} />
    </ResultCard>
  );
}

export function GreatestNamePage() {
  return (
    <ToolPage tool="greatest">
      {({ lang, s, calcLocale, isPlus }) => <GreatestNameBody lang={lang} s={s} calcLocale={calcLocale} isPlus={isPlus} />}
    </ToolPage>
  );
}

function GreatestNameBody({ lang, s, calcLocale, isPlus }: { lang: string; s: HisabStrings; calcLocale: CalculatorLocale; isPlus: boolean }) {
  const [name, setName] = useState('');
  const [mother, setMother] = useState('');
  const [submitted, setSubmitted] = useState<{ name: string; mother: string } | null>(null);
  if (!isPlus) {
    return (
      <>
        <GreatestNameResultView name={SAMPLE.name} mother={SAMPLE.mother} lang={lang} s={s} sample />
        <LockedCard lang={lang} s={s} />
      </>
    );
  }
  return (
    <>
      <Form
        s={s}
        onSubmit={() => {
          if (!name.trim() || !mother.trim()) return;
          setSubmitted({ name, mother });
          trackEvent('calculation_complete', { tool: 'greatest_name', lang: lang as Lang });
        }}
      >
        <NameField locale={calcLocale} label={s.yourName} value={name} onChange={setName} />
        <NameField locale={calcLocale} label={s.motherName} value={mother} onChange={setMother} />
      </Form>
      {submitted ? <GreatestNameResultView name={submitted.name} mother={submitted.mother} lang={lang} s={s} /> : null}
    </>
  );
}

// ------------------------------------------------------------------ 4.2 Sūrah for a Need

function SurahResultView({
  name,
  mother,
  date,
  intention,
  lang,
  s,
  sample,
}: {
  name: string;
  mother: string;
  date: Date;
  intention: string;
  lang: string;
  s: HisabStrings;
  sample?: boolean;
}) {
  const { abjad } = useAbjad();
  const day = useMemo(() => hijriDayOfMonth(date), [date]);
  const r = useMemo(() => surahForNeed(name, mother, day, intention, abjad), [name, mother, day, intention, abjad]);
  return (
    <ResultCard s={s} sample={sample}>
      <div className="space-y-1 text-center">
        <p className="text-xl font-bold text-slate-900 dark:text-white">{fill(s.surah.result, { n: r.surah, name: lang === 'ar' || lang === 'ur' ? r.meta.nameAr : r.meta.name })}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{fill(s.hijriDayValue, { day })}</p>
      </div>
      <CalculationTrace trace={r.trace} />
      <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
        <SurahText surah={r.surah} lang={lang} />
      </div>
    </ResultCard>
  );
}

export function SurahForNeedPage() {
  return (
    <ToolPage tool="surah">
      {({ lang, s, calcLocale, isPlus }) => <SurahBody lang={lang} s={s} calcLocale={calcLocale} isPlus={isPlus} />}
    </ToolPage>
  );
}

function SurahBody({ lang, s, calcLocale, isPlus }: { lang: string; s: HisabStrings; calcLocale: CalculatorLocale; isPlus: boolean }) {
  const [name, setName] = useState('');
  const [mother, setMother] = useState('');
  const [dateStr, setDateStr] = useState(getLocalToday);
  const [intention, setIntention] = useState('');
  const [submitted, setSubmitted] = useState<{ name: string; mother: string; date: Date; intention: string } | null>(null);
  const [sampleDate] = useState(() => new Date());

  if (!isPlus) {
    return (
      <>
        <SurahResultView name={SAMPLE.name} mother={SAMPLE.mother} date={sampleDate} intention={SAMPLE.intention} lang={lang} s={s} sample />
        <LockedCard lang={lang} s={s} />
      </>
    );
  }
  return (
    <>
      <Form
        s={s}
        onSubmit={() => {
          const date = parseLocalDate(dateStr);
          if (!name.trim() || !mother.trim() || !intention.trim() || !date) return;
          setSubmitted({ name, mother, date, intention });
          trackEvent('calculation_complete', { tool: 'surah_for_need', lang: lang as Lang });
        }}
      >
        <NameField locale={calcLocale} label={s.yourName} value={name} onChange={setName} />
        <NameField locale={calcLocale} label={s.motherName} value={mother} onChange={setMother} />
        <label className="flex flex-col gap-1.5">
          <span className="text-base text-slate-700 dark:text-slate-300">{s.surah.prayerDate}</span>
          <input
            type="date"
            data-clarity-mask="true"
            value={dateStr}
            onChange={(e) => setDateStr(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </label>
        <NameField
          locale={calcLocale}
          label={s.surah.intention}
          value={intention}
          onChange={setIntention}
          placeholder={s.surah.intentionPlaceholder}
          showPicker={false}
        />
        <div className="space-y-1.5">
          <p className="text-sm text-slate-500 dark:text-slate-400">{s.surah.chipsLabel}</p>
          <div className="flex flex-wrap gap-2" dir="rtl" data-no-ar>
            {INTENTION_CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setIntention(c)}
                aria-pressed={intention === c}
                className={`rounded-full border px-3 py-1 font-arabic text-sm ${
                  intention === c
                    ? 'border-purple-400 bg-purple-50 text-purple-800 dark:border-purple-600 dark:bg-purple-950/40 dark:text-purple-200'
                    : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </Form>
      {submitted ? <SurahResultView {...submitted} lang={lang} s={s} /> : null}
    </>
  );
}

// ------------------------------------------------------------------ 4.3 Ghālib wal-Maghlūb

function GhalibResultView({
  name,
  mother,
  matter,
  afterMaghrib,
  now,
  type,
  lang,
  s,
  sample,
}: {
  name: string;
  mother: string;
  matter: string;
  afterMaghrib: boolean;
  now: Date;
  type: MatterType | null;
  lang: string;
  s: HisabStrings;
  sample?: boolean;
}) {
  const { abjad } = useAbjad();
  const day = useMemo(() => hijriDayNow(now, afterMaghrib), [now, afterMaghrib]);
  const r = useMemo(() => ghalibWalMaghlub(name, mother, matter, day, abjad, afterMaghrib), [name, mother, matter, day, abjad, afterMaghrib]);
  const ghalib = r.side === 'ghalib';
  return (
    <ResultCard s={s} sample={sample}>
      {type ? <p className="text-center text-sm font-semibold text-slate-700 dark:text-slate-200">{s.ghalib.headingFor[type]}</p> : null}
      <div
        className={`rounded-xl p-4 text-center ${
          ghalib ? 'bg-emerald-50 dark:bg-emerald-950/30' : 'bg-slate-100 dark:bg-slate-800/70'
        }`}
        data-side={r.side}
      >
        <p className={`text-lg font-bold ${ghalib ? 'text-emerald-800 dark:text-emerald-200' : 'text-slate-800 dark:text-slate-100'}`}>
          {ghalib ? s.ghalib.sideGhalib : s.ghalib.sideMaghlub}
        </p>
        <p className="mt-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">
          {fill(s.ghalib.resultNumber, { n: r.result })} · {fill(s.hijriDayValue, { day })}
        </p>
      </div>
      <CalculationTrace trace={r.trace} />
    </ResultCard>
  );
}

export function GhalibWalMaghlubPage() {
  return (
    <ToolPage tool="ghalib">
      {({ lang, s, calcLocale, isPlus }) => <GhalibBody lang={lang} s={s} calcLocale={calcLocale} isPlus={isPlus} />}
    </ToolPage>
  );
}

function GhalibBody({ lang, s, calcLocale, isPlus }: { lang: string; s: HisabStrings; calcLocale: CalculatorLocale; isPlus: boolean }) {
  const [name, setName] = useState('');
  const [mother, setMother] = useState('');
  const [matter, setMatter] = useState('');
  const [type, setType] = useState<MatterType | null>(null);
  const [afterMaghrib, setAfterMaghrib] = useState(false);
  const [submitted, setSubmitted] = useState<{ name: string; mother: string; matter: string; afterMaghrib: boolean; now: Date; type: MatterType | null } | null>(null);
  const [sampleNow] = useState(() => new Date());

  if (!isPlus) {
    return (
      <>
        <GhalibResultView name={SAMPLE.name} mother={SAMPLE.mother} matter={SAMPLE.matter} afterMaghrib={false} now={sampleNow} type="business" lang={lang} s={s} sample />
        <LockedCard lang={lang} s={s} />
      </>
    );
  }
  return (
    <>
      <Form
        s={s}
        onSubmit={() => {
          if (!name.trim() || !mother.trim() || !matter.trim()) return;
          setSubmitted({ name, mother, matter, afterMaghrib, now: new Date(), type });
          trackEvent('calculation_complete', { tool: 'ghalib_wal_maghlub', lang: lang as Lang });
        }}
      >
        <NameField locale={calcLocale} label={s.yourName} value={name} onChange={setName} />
        <NameField locale={calcLocale} label={s.motherName} value={mother} onChange={setMother} />
        <div className="space-y-1.5">
          <p className="text-sm text-slate-500 dark:text-slate-400">{s.ghalib.matterType}</p>
          <div className="flex flex-wrap gap-2">
            {MATTER_TYPES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setType(type === m ? null : m)}
                aria-pressed={type === m}
                className={`rounded-full border px-3 py-1 text-sm ${
                  type === m
                    ? 'border-purple-400 bg-purple-50 text-purple-800 dark:border-purple-600 dark:bg-purple-950/40 dark:text-purple-200'
                    : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {s.ghalib.types[m]}
              </button>
            ))}
          </div>
        </div>
        <NameField
          locale={calcLocale}
          label={s.ghalib.matter}
          value={matter}
          onChange={setMatter}
          placeholder={s.ghalib.matterPlaceholder}
          showPicker={false}
        />
        <label className="flex min-h-[44px] items-center gap-3 text-sm text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={afterMaghrib}
            onChange={(e) => setAfterMaghrib(e.target.checked)}
            className="h-5 w-5 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
          />
          {s.ghalib.afterMaghrib}
        </label>
      </Form>
      {submitted ? <GhalibResultView {...submitted} lang={lang} s={s} /> : null}
    </>
  );
}
