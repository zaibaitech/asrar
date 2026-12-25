'use client';

import { useState } from 'react';
import { Star, Link2 } from 'lucide-react';
import { Card } from './Card';
import { AbjadSystemUsedNote } from '../../../components/AbjadSystemUsedNote';
import { pick, ELEMENT_NAME, type Locale } from '../lib/i18nText';
import { getLetterBreakdown, calculateSaghir } from '../lib/coreCalculations';
import { getAbjadMap } from '../../../lib/abjad-maps';
import { findLatinForArabic } from '../lib/nameTransliterations';
import { DIVINE_NAME_MEANING } from '../lib/divineNameMeanings';
import {
  ELEMENT_EMOJI,
  computeNameInsights,
  computePhraseInsights,
  computeDhikrCounts,
  type TextProfile,
  type ElementType,
} from '../lib/textAnalysis';
import { DHIKR_TIMING, DHIKR_PREPARATION, DHIKR_ETIQUETTE } from '../lib/calculatorContent';
import { useLanguage } from '../../../contexts/LanguageContext';
import { TraceSteps } from '../../ilmHisab/CalculationTrace';
import { abjadTotalTrace } from '../../ilmHisab/calculators';
import { InfoDisclosure, InfoIconButton } from './InfoDisclosure';
import type { CalculationType } from './calculatorTypes';
import { useCalculatorTranslations, type CalculatorLocale } from '../i18n';

const ELEMENT_BAR_COLOR: Record<ElementType, string> = {
  fire: '#f97316',
  water: '#38bdf8',
  air: '#67e8f9',
  earth: '#34d399',
};

// divineResonance/quranicResonance/sadaqah/sadaqahDay never reach this
// component (CalculatorTypeForm routes them elsewhere) — entries kept only
// for type safety. 'quran' does reach it, via QuranVerseResult wrapping this
// component once the verse's own Arabic text has been fetched and analyzed.
const ANALYSIS_TITLE_KEY: Record<CalculationType, string> = {
  name: 'analysisTitleName',
  phrase: 'analysisTitlePhrase',
  dhikr: 'analysisTitleDhikr',
  general: 'analysisTitleGeneral',
  divineResonance: 'typeDivineResonance',
  quranicResonance: 'typeQuranicResonance',
  quran: 'typeQuran',
  sadaqah: 'typeSadaqah',
  sadaqahDay: 'typeSadaqahDay',
};

function Pill({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-900/30 px-2.5 py-1 text-sm text-indigo-600 dark:text-indigo-400">{children}</span>;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-base font-semibold text-indigo-600 dark:text-indigo-400">{children}</p>;
}

export function CalculatorResult({
  locale,
  profile,
  calcType,
}: {
  locale: CalculatorLocale;
  profile: TextProfile;
  calcType: CalculationType;
}) {
  const { t, raw } = useCalculatorTranslations(locale);
  const uiLocale = locale as Locale;
  const [openMetric, setOpenMetric] = useState<string | null>(null);

  const letterBreakdown = getLetterBreakdown(profile.normalizedText, getAbjadMap(profile.system));
  const { uiLanguage, t: tApp } = useLanguage();
  const latin = findLatinForArabic(profile.normalizedText);

  const numbers: { key: string; label: string; value: number; kind: 'classical' | 'traditional'; formula: string }[] = [
    { key: 'kabir', label: t('kabir'), value: profile.kabir, kind: 'classical', formula: t('kabirFormula') },
    { key: 'saghir', label: t('saghir'), value: profile.saghir, kind: 'classical', formula: t('saghirFormula') },
    { key: 'wusta', label: t('wusta'), value: profile.wusta, kind: 'traditional', formula: t('wustaFormula') },
    { key: 'sirr', label: t('sirr'), value: profile.sirr, kind: 'traditional', formula: t('sirrFormula') },
    { key: 'kamal', label: t('kamal'), value: profile.kamal, kind: 'traditional', formula: t('kamalFormula') },
    { key: 'bast', label: t('bast'), value: profile.bast, kind: 'traditional', formula: t('bastFormula') },
  ];
  const openMetricData = numbers.find((n) => n.key === openMetric) ?? null;

  const elements: ElementType[] = ['fire', 'water', 'air', 'earth'];

  const nameInsights = calcType === 'name' ? computeNameInsights(profile) : null;
  // A Qur'an verse's own Arabic text is analyzed the same way a phrase is —
  // repeated letters and sacred-number resonance apply just as well to it.
  const phraseInsights = calcType === 'phrase' || calcType === 'quran' ? computePhraseInsights(profile) : null;
  const dhikrCounts = calcType === 'dhikr' ? computeDhikrCounts(profile) : null;

  const tellsItems = raw<string[]>('analysisTellsItems');
  const notItems = raw<string[]>('analysisNotItems');

  const divineThemes =
    nameInsights?.divineNameMatches.map((m) => (DIVINE_NAME_MEANING[m.number] ? pick(uiLocale, DIVINE_NAME_MEANING[m.number]) : m.transliteration)) ?? [];

  return (
    <div className="flex flex-col gap-3">
      {/* 1. Name header — the calculated text, not a personality verdict */}
      <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-800 px-4 py-6 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.15em] text-slate-500">{t(ANALYSIS_TITLE_KEY[calcType])}</p>
        <p dir="rtl" lang="ar" className="text-5xl font-medium text-indigo-600 dark:text-indigo-400 font-arabic">
          {profile.normalizedText}
        </p>
        {latin && <p className="text-base text-slate-600 dark:text-slate-300">{latin}</p>}
        <p className="mt-1 text-sm text-slate-500">{t('methodologyLabel')}</p>
      </div>

      {/* 2. Numerical signature — the primary, unambiguous result */}
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-800 px-4 py-5 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.15em] text-indigo-600 dark:text-indigo-400">{t('numericalSignature')}</p>
        <p className="text-sm text-slate-500">{t('abjadKabirLabel')}</p>
        <p className="text-6xl font-bold text-indigo-600 dark:text-indigo-400">{profile.kabir}</p>
        <AbjadSystemUsedNote />
        {letterBreakdown.length > 0 && (
          <p dir="ltr" className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-base text-slate-500 dark:text-slate-400">
            {letterBreakdown.map((lv, i) => (
              <span key={i} className="flex items-center gap-1.5">
                {i > 0 && <span className="text-slate-600">+</span>}
                <span dir="rtl" className="text-slate-700 dark:text-slate-200 font-arabic">
                  {lv.char}
                </span>
                <span>= {lv.value}</span>
              </span>
            ))}
            <span className="font-semibold text-slate-700 dark:text-slate-200" data-testid="abjad-total-line">
              = {profile.kabir}
            </span>
          </p>
        )}
        <div className="mt-1">
          <InfoDisclosure label={t('howCalculated')} icon="chevron">
            <span className="block text-start">
              <TraceSteps
                trace={abjadTotalTrace(profile.normalizedText, getAbjadMap(profile.system), profile.kabir)}
                lang={uiLanguage}
                systemLabels={{ maghribi: tApp.abjadSystem.maghribi, mashriqi: tApp.abjadSystem.mashriqi }}
              />
            </span>
            <span className="mt-2 block">{t('howCalculatedBody')}</span>
          </InfoDisclosure>
        </div>
      </div>

      {/* 3. Letter composition */}
      {profile.letterFrequency.length > 0 && (
        <Card className="flex flex-col gap-3">
          <SectionTitle>{t('letterFrequency')}</SectionTitle>
          <p dir="ltr" className="flex flex-wrap justify-center gap-2 text-3xl text-slate-900 dark:text-slate-100 font-arabic">
            {letterBreakdown.map((lv, i) => (
              <span key={i} dir="rtl">
                {lv.char}
              </span>
            ))}
          </p>
          <div className="flex flex-col gap-2">
            {profile.letterFrequency.map((f) => {
              const max = profile.letterFrequency[0]?.count || 1;
              return (
                <div key={f.letter} className="flex items-center gap-2">
                  <span dir="rtl" className="w-5 shrink-0 text-center text-lg text-slate-900 dark:text-slate-100 font-arabic">
                    {f.letter}
                  </span>
                  <span className="w-8 shrink-0 text-end text-sm text-slate-500">{f.value}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/5">
                    <div className="h-full rounded-full bg-indigo-600" style={{ width: `${(f.count / max) * 100}%` }} />
                  </div>
                  <span className="w-8 shrink-0 text-sm text-slate-500 dark:text-slate-400">×{f.count}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 dark:border-white/5 pt-2 text-sm text-slate-500">
            <span>
              {t('totalLettersLabel')}: <span className="text-slate-600 dark:text-slate-300">{profile.letterFrequency.reduce((s, f) => s + f.count, 0)}</span>
            </span>
            <span>
              {t('uniqueLettersLabel')}: <span className="text-slate-600 dark:text-slate-300">{profile.letterFrequency.length}</span>
            </span>
          </div>
        </Card>
      )}

      {/* 4. Numerical profile — each value traceable to its own formula */}
      <Card className="flex flex-col gap-3">
        <SectionTitle>{t('numericalProfileTitle')}</SectionTitle>
        <div className="grid grid-cols-3 gap-2">
          {numbers.map((n) => (
            <button
              key={n.key}
              type="button"
              onClick={() => setOpenMetric((cur) => (cur === n.key ? null : n.key))}
              className={`relative rounded-xl border px-2 py-2 text-center ${
                openMetric === n.key ? 'border-indigo-400 dark:border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30' : 'border-slate-100 dark:border-white/5 bg-white dark:bg-slate-900'
              }`}
            >
              <span className="absolute end-1.5 top-1.5 text-slate-500">
                <InfoIconButton onClick={() => setOpenMetric((cur) => (cur === n.key ? null : n.key))} active={openMetric === n.key} />
              </span>
              <p className="text-xl font-semibold text-indigo-600 dark:text-indigo-400">{n.value}</p>
              <p className="text-xs uppercase tracking-wide text-slate-500">{n.label}</p>
            </button>
          ))}
        </div>
        {openMetricData && (
          <div className="rounded-lg bg-slate-100 dark:bg-slate-900/60 p-2.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            <p className="mb-1 font-medium text-slate-600 dark:text-slate-300">
              {openMetricData.kind === 'classical' ? t('classicalCalculation') : t('traditionalUnverified')}
            </p>
            <p>{openMetricData.formula}</p>
          </div>
        )}
      </Card>

      {/* 5. Elemental correspondence */}
      <Card className="flex flex-col gap-3">
        <div>
          <SectionTitle>{t('elementalComposition')}</SectionTitle>
          <p className="text-sm text-slate-500">{t('elementalCorrespondenceSubtitle')}</p>
        </div>
        <div className="flex flex-col gap-2">
          {elements.map((el) => (
            <div key={el} className="flex items-center gap-2">
              <span className="w-16 shrink-0 text-sm text-slate-500 dark:text-slate-400">
                {ELEMENT_EMOJI[el]} {pick(uiLocale, ELEMENT_NAME[el])}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/5">
                <div className="h-full rounded-full" style={{ width: `${profile.elemental.percents[el]}%`, backgroundColor: ELEMENT_BAR_COLOR[el] }} />
              </div>
              <span className="w-9 shrink-0 text-end text-sm text-slate-500 dark:text-slate-400">{profile.elemental.percents[el]}%</span>
            </div>
          ))}
        </div>
        {profile.elemental.dominantElements.length > 0 && (
          <p className="text-sm text-slate-500">
            {t('dominantElement')}: {profile.elemental.dominantElements.map((e) => pick(uiLocale, ELEMENT_NAME[e])).join(' + ')}
            {profile.elemental.weakestElements.length > 0 &&
              ` · ${t('weakestElement')}: ${profile.elemental.weakestElements.map((e) => pick(uiLocale, ELEMENT_NAME[e])).join(' + ')}`}
          </p>
        )}
        <InfoDisclosure label={`${t('balanceScore')}: ${profile.elemental.balanceScore}% (${t('derivedMetricLabel')})`}>
          {t('balanceIndexFormula')}
        </InfoDisclosure>
      </Card>

      {/* 6. Letter-by-letter correspondence */}
      {letterBreakdown.length > 0 && (
        <Card className="flex flex-col gap-3">
          <SectionTitle>{t('letterCorrespondencesTitle')}</SectionTitle>
          <div className="flex flex-col divide-y divide-slate-100 dark:divide-white/5">
            {profile.letterFrequency.map((f) => (
              <div key={f.letter} className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
                <span dir="rtl" className="text-2xl text-indigo-600 dark:text-indigo-400 font-arabic">
                  {f.letter}
                </span>
                <div className="text-end text-sm text-slate-500 dark:text-slate-400">
                  <p>
                    {t('abjadValueLabel')}: <span className="text-slate-700 dark:text-slate-200">{f.value}</span> · {t('frequencyLabel')}: {f.count}×
                  </p>
                  <p>
                    {t('elementLabel')}: {ELEMENT_EMOJI[f.element]} {pick(uiLocale, ELEMENT_NAME[f.element])}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-sm text-slate-500">
            {t('correspondenceSystemLabel')}: {t('correspondenceSystemName')}
          </p>
          <p className="text-sm leading-relaxed text-slate-500">{t('correspondenceNote')}</p>
        </Card>
      )}

      {/* 7. Zodiacal correspondence — explicitly not a natal zodiac sign */}
      <Card className="flex flex-col items-center gap-2 text-center">
        <SectionTitle>{t('zodiacalCorrespondenceTitle')}</SectionTitle>
        {profile.zodiac ? (
          <>
            <span className="text-4xl text-indigo-600 dark:text-indigo-400">{profile.zodiac.symbol}</span>
            <p className="text-xl font-semibold text-indigo-600 dark:text-indigo-400">{profile.zodiac[locale]}</p>
            <p className="text-sm text-slate-500">{t('letterBasedCorrespondence')}</p>
            <InfoDisclosure label={t('howCalculated')}>{t('zodiacDisclaimer')}</InfoDisclosure>
          </>
        ) : (
          <p className="text-base text-slate-500">{t('zodiacUnavailable')}</p>
        )}
      </Card>

      {nameInsights && (
        <>
          {/* 8. Symbolic archetype */}
          <Card className="flex flex-col gap-2">
            <SectionTitle>{t('archetype')}</SectionTitle>
            <p className="text-xl font-semibold text-indigo-600 dark:text-indigo-400">{pick(uiLocale, nameInsights.archetype.title)}</p>
            <p className="text-base text-slate-600 dark:text-slate-300">{pick(uiLocale, nameInsights.archetype.description)}</p>
            <div>
              <p className="mb-1 text-sm font-medium text-slate-500">{t('themesLabel')}</p>
              <div className="flex flex-wrap gap-1.5">
                {nameInsights.archetype.qualities[uiLocale].map((q) => (
                  <Pill key={q}>{q}</Pill>
                ))}
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-500">{t('archetypeDisclaimer')}</p>
            <div className="border-t border-slate-100 dark:border-white/5 pt-2">
              <p className="text-sm font-medium text-slate-500">{t('spiritualGuidance')}</p>
              <p className="text-base text-slate-600 dark:text-slate-300">{pick(uiLocale, nameInsights.guidance)}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="font-medium text-slate-500">{t('bestTimeWindow')}</p>
                <p className="text-slate-600 dark:text-slate-300">{pick(uiLocale, nameInsights.bestTime)}</p>
              </div>
              <div>
                <p className="font-medium text-slate-500">{t('powerDays')}</p>
                <p className="text-slate-600 dark:text-slate-300">{pick(uiLocale, nameInsights.powerDay)}</p>
              </div>
            </div>
          </Card>

          {/* 9. Divine-name correspondences */}
          {nameInsights.divineNameMatches.length > 0 && (
            <Card className="flex flex-col gap-3">
              <div>
                <SectionTitle>{t('divineNameResonance')}</SectionTitle>
                <p className="text-sm text-slate-500">{t('divineNameSubtitle')}</p>
              </div>
              <div className="flex flex-col gap-2">
                {nameInsights.divineNameMatches.map((m, i) => {
                  const isClosest = i === 0;
                  const matchLabel = m.distance === 0 ? t('exactMatchLabel') : isClosest ? t('closestMatchLabel') : t('numericalCorrespondenceLabel');
                  const diff = m.abjadValue - profile.kabir;
                  const diffStr = diff > 0 ? `+${diff}` : `${diff}`;
                  const divineSaghir = calculateSaghir(m.abjadValue);
                  const meaning = DIVINE_NAME_MEANING[m.number] ? pick(uiLocale, DIVINE_NAME_MEANING[m.number]) : null;
                  return (
                    <div key={m.number} className={`rounded-xl border px-3 py-2.5 ${isClosest ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-900/20' : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900/60'}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p dir="rtl" className="text-2xl text-indigo-600 dark:text-indigo-400 font-arabic">
                            {m.arabic}
                          </p>
                          <p className="text-base font-medium text-slate-700 dark:text-slate-200">{m.transliteration}</p>
                          {meaning && <p className="text-sm text-slate-500">{meaning}</p>}
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className="text-base font-semibold text-indigo-600 dark:text-indigo-400">{m.abjadValue}</span>
                          <span
                            className={`flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs ${
                              isClosest ? 'border-indigo-300 dark:border-indigo-700 text-indigo-600 dark:text-indigo-400' : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {isClosest ? <Star size={10} aria-hidden /> : <Link2 size={10} aria-hidden />}
                            {matchLabel}
                          </span>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-slate-100 dark:border-white/5 pt-1.5 text-xs text-slate-500">
                        <span>
                          {t('kabir')}: {profile.kabir} ↔ {m.abjadValue} ({diffStr})
                        </span>
                        <span>
                          {t('reducedValueLabel')}: {profile.saghir} ↔ {divineSaghir}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <InfoDisclosure label={t('whyThese')}>
                <p>{t('whyTheseIntro')}</p>
                <p className="mt-1.5">
                  <span className="text-slate-600 dark:text-slate-300">{t('whyTheseRuleLabel')}:</span> {t('whyTheseRuleValue')}
                </p>
                <p className="mt-1.5">{t('whyTheseMultipleSystems')}</p>
              </InfoDisclosure>
              <p className="text-sm leading-relaxed text-slate-500">{t('divineNameEsotericNote')}</p>
            </Card>
          )}

          {/* Symbolic attribute themes drawn from the matched Divine Names */}
          {divineThemes.length > 0 && (
            <Card className="flex flex-col gap-2">
              <div>
                <SectionTitle>{t('attributeThemesTitle')}</SectionTitle>
                <p className="text-sm text-slate-500">{t('attributeThemesSubtitle')}</p>
              </div>
              <div>
                <p className="mb-1 text-sm font-medium text-slate-500">{t('primaryThemeLabel')}</p>
                <Pill>{divineThemes[0]}</Pill>
              </div>
              {divineThemes.length > 1 && (
                <div>
                  <p className="mb-1 text-sm font-medium text-slate-500">{t('secondaryThemesLabel')}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {divineThemes.slice(1).map((theme) => (
                      <Pill key={theme}>{theme}</Pill>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* Spiritual reflection — contemplative, not deterministic */}
          {divineThemes.length > 0 && (
            <Card className="flex flex-col gap-2">
              <SectionTitle>{t('spiritualReflectionTitle')}</SectionTitle>
              <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {t('spiritualReflectionBody', {
                  themes: new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(divineThemes),
                })}
              </p>
            </Card>
          )}

          {/* 10. Suggested dhikr / numerical reflection */}
          <Card className="flex flex-col gap-2">
            <SectionTitle>{t('recommendedDhikrCounts')}</SectionTitle>
            <div className="flex flex-wrap gap-1.5">
              {nameInsights.dhikrCounts.map((c, i) => (
                <Pill key={`${c}-${i}`}>{c}</Pill>
              ))}
            </div>
            <p className="text-sm leading-relaxed text-slate-500">{t('dhikrDisclaimer')}</p>
            <InfoDisclosure label={t('dhikrWhyThese')}>{t('dhikrWhyTheseBody')}</InfoDisclosure>
          </Card>
        </>
      )}

      {phraseInsights && (
        <Card className="flex flex-col gap-3">
          {phraseInsights.repeatedLetters.length > 0 && (
            <div>
              <SectionTitle>{t('repeatedLetters')}</SectionTitle>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {phraseInsights.repeatedLetters.map((f) => (
                  <span key={f.letter} className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-sm">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ELEMENT_BAR_COLOR[f.element] }} />
                    <span dir="rtl" className="text-base text-slate-900 dark:text-slate-100 font-arabic">
                      {f.letter}
                    </span>
                    <span className="text-slate-500">×{f.count}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
          {phraseInsights.sacredMatch && (
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                {t('nearSacredNumber')}: {phraseInsights.sacredMatch.nearest}
              </p>
              <p className="text-base text-slate-600 dark:text-slate-300">{pick(uiLocale, phraseInsights.sacredMatch.significance)}</p>
            </div>
          )}
        </Card>
      )}

      {dhikrCounts && (
        <Card className="flex flex-col gap-3">
          <SectionTitle>{t('suggestedCounts')}</SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {dhikrCounts.valueBased && <Pill>{t('valueBased')}: {dhikrCounts.valueBased}</Pill>}
            {dhikrCounts.traditional.map((c) => (
              <Pill key={c}>{c}</Pill>
            ))}
          </div>
          <p className="text-sm leading-relaxed text-slate-500">{t('dhikrDisclaimer')}</p>
          <InfoDisclosure label={t('dhikrWhyThese')}>{t('dhikrWhyTheseBody')}</InfoDisclosure>
          <div>
            <p className="mb-1 text-sm font-medium text-slate-500 dark:text-slate-400">{t('bestTimesToPractice')}</p>
            <p className="text-base text-slate-600 dark:text-slate-300">{DHIKR_TIMING.map((t2) => pick(uiLocale, t2)).join(' · ')}</p>
          </div>
          <div>
            <p className="mb-1 text-sm font-medium text-slate-500 dark:text-slate-400">{t('practiceGuidance')}</p>
            <p className="text-sm text-slate-500">
              {t('preparation')}: {DHIKR_PREPARATION.map((p) => pick(uiLocale, p)).join(', ')}
            </p>
            <p className="text-sm text-slate-500">
              {t('etiquette')}: {DHIKR_ETIQUETTE.map((p) => pick(uiLocale, p)).join(', ')}
            </p>
          </div>
        </Card>
      )}

      {/* 11. What this analysis can / cannot tell you */}
      <Card className="flex flex-col gap-3">
        <div>
          <SectionTitle>{t('analysisTellsTitle')}</SectionTitle>
          <ul className="mt-1.5 flex flex-col gap-1">
            {tellsItems.map((item) => (
              <li key={item} className="flex items-start gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                <span className="mt-0.5 text-emerald-400">✓</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="border-t border-slate-100 dark:border-white/5 pt-2">
          <SectionTitle>{t('analysisNotTitle')}</SectionTitle>
          <ul className="mt-1.5 flex flex-col gap-1">
            {notItems.map((item) => (
              <li key={item} className="flex items-start gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                <span className="mt-0.5 text-red-400">✕</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </Card>

      {/* 12. Methodology & sources */}
      <Card className="flex flex-col gap-2">
        <SectionTitle>{t('methodologyTitle')}</SectionTitle>
        <dl className="flex flex-col gap-1.5 text-sm">
          {[
            [t('methodologyTraditionLabel'), t('methodologyTraditionValue')],
            [t('methodologyPrimarySystemLabel'), t('methodologyPrimarySystemValue')],
            [t('correspondenceSystemLabel'), t('correspondenceSystemName')],
            [t('methodologyInterpretiveLabel'), t('methodologyInterpretiveValue')],
            [t('methodologyBirthDataLabel'), t('methodologyBirthDataValue')],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-2">
              <dt className="text-slate-500">{label}</dt>
              <dd className="text-end text-slate-600 dark:text-slate-300">{value}</dd>
            </div>
          ))}
        </dl>
        <InfoDisclosure label={t('learnMore')} icon="chevron">
          {t('learnMoreBody')}
        </InfoDisclosure>
      </Card>
    </div>
  );
}
