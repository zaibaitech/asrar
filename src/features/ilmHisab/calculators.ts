/**
 * Classical ʿIlm al-Ḥisāb calculators (Asrār Plus, Phase 1). Pure functions.
 *
 * Every name/text total is H(x) = Asrār's own Abjad total with the visitor's
 * active table (see engine.ts). Each calculator returns its result plus a
 * `trace` for the free "How this was calculated" breakdown.
 */
import { DIVINE_NAMES, divineNameAbjadValue, type DivineName } from '@/src/data/divine-names';
import { abjadSystemOfMap, type AbjadSystemKey } from '@/src/lib/abjad-maps';
import { QURAN_META, type SurahMeta } from '@/src/features/calculator/lib/quranMeta';
import { abjadTotal, letterBreakdown, reduceToRange, reductionSteps } from './engine';
import type { LetterValue } from '@/src/features/calculator/lib/coreCalculations';

// ------------------------------------------------------------------ trace

/** Step labels; the UI translates them (src/features/ilmHisab/i18n). */
export type TraceLabel =
  | 'yourName'
  | 'motherName'
  | 'intention'
  | 'matter'
  | 'hijriDay'
  | 'constant328'
  | 'constant20'
  | 'nameValue'
  | 'motherNameValue'
  | 'rootValue'
  | 'abjadTotal';

export type TraceNote = 'dependsOnHijriDay' | 'afterMaghrib' | 'surahRange' | 'nameRange' | 'ghalibRange' | 'burjRange';

export type TraceStep =
  | { kind: 'value'; label: TraceLabel; value: number; text?: string; letters?: LetterValue[] }
  | { kind: 'subtotal'; value: number; parts: number[] }
  | { kind: 'reduce'; total: number; n: number; result: number; working: number[] }
  | { kind: 'multiply'; a: number; b: number; result: number; label?: TraceLabel }
  | { kind: 'note'; note: TraceNote };

export interface CalculationTrace {
  /** The letter table used — shown at the top of every breakdown. */
  system: AbjadSystemKey;
  steps: TraceStep[];
}

function textStep(label: TraceLabel, text: string, abjad: Record<string, number>): TraceStep & { kind: 'value' } {
  return { kind: 'value', label, text: text.trim(), value: abjadTotal(text, abjad), letters: letterBreakdown(text, abjad) };
}

function reduceStep(total: number, n: number): TraceStep & { kind: 'reduce' } {
  return { kind: 'reduce', total, n, result: reduceToRange(total, n), working: reductionSteps(total, n) };
}

// ------------------------------------------------------------------ 4.1 Greatest Name

export const GREATEST_NAME_CONSTANT = 328;
export const GREATEST_NAME_MULTIPLIER = 55;

export interface GreatestNameResult {
  position: number;
  name: DivineName;
  rootValue: number;
  recitationCount: number;
  trace: CalculationTrace;
}

/** position = reduce(H(name) + H(mother) + 328, 99); count = rootValue × 55. */
export function greatestName(yourName: string, motherName: string, abjad: Record<string, number>): GreatestNameResult {
  const a = textStep('yourName', yourName, abjad);
  const b = textStep('motherName', motherName, abjad);
  const total = a.value + b.value + GREATEST_NAME_CONSTANT;
  const reduce = reduceStep(total, 99);
  const name = DIVINE_NAMES.find((n) => n.number === reduce.result);
  if (!name) throw new Error(`No Divine Name at position ${reduce.result}`);
  const rootValue = divineNameAbjadValue(name.arabic, abjad);
  const recitationCount = rootValue * GREATEST_NAME_MULTIPLIER;
  return {
    position: reduce.result,
    name,
    rootValue,
    recitationCount,
    trace: {
      system: abjadSystemOfMap(abjad),
      steps: [
        a,
        b,
        { kind: 'value', label: 'constant328', value: GREATEST_NAME_CONSTANT },
        { kind: 'subtotal', value: total, parts: [a.value, b.value, GREATEST_NAME_CONSTANT] },
        reduce,
        { kind: 'note', note: 'nameRange' },
        { kind: 'value', label: 'rootValue', text: name.arabic, value: rootValue },
        { kind: 'multiply', a: rootValue, b: GREATEST_NAME_MULTIPLIER, result: recitationCount },
      ],
    },
  };
}

// ------------------------------------------------------------------ 4.2 Sūrah for a Need

/** Intention chips (Arabic text filled into the field). No health/healing chips. */
export const INTENTION_CHIPS = [
  'الزواج',
  'السفر',
  'العمل',
  'الدين',
  'الشيء المفقود',
  'قضية',
  'طلب العلم',
  'النجاح',
  'التجارة',
  'الرزق',
  'الذرية',
  'الهداية',
  'المغفرة',
  'الحماية',
] as const;

export interface SurahForNeedResult {
  surah: number;
  meta: SurahMeta;
  trace: CalculationTrace;
}

/** surah = reduce(H(name) + H(mother) + hijriDay + H(intention), 114). */
export function surahForNeed(
  yourName: string,
  motherName: string,
  hijriDay: number,
  intention: string,
  abjad: Record<string, number>
): SurahForNeedResult {
  const a = textStep('yourName', yourName, abjad);
  const b = textStep('motherName', motherName, abjad);
  const i = textStep('intention', intention, abjad);
  const total = a.value + b.value + hijriDay + i.value;
  const reduce = reduceStep(total, 114);
  return {
    surah: reduce.result,
    meta: QURAN_META[reduce.result],
    trace: {
      system: abjadSystemOfMap(abjad),
      steps: [
        a,
        b,
        { kind: 'value', label: 'hijriDay', value: hijriDay },
        i,
        { kind: 'subtotal', value: total, parts: [a.value, b.value, hijriDay, i.value] },
        reduce,
        { kind: 'note', note: 'surahRange' },
        { kind: 'note', note: 'dependsOnHijriDay' },
      ],
    },
  };
}

// ------------------------------------------------------------------ 4.3 Ghālib wal-Maghlūb

export const GHALIB_CONSTANT = 20;
export type GhalibSide = 'ghalib' | 'maghlub';
/** Heading only — the maths is the same for every type. */
export const MATTER_TYPES = ['decision', 'business', 'contest', 'dispute'] as const;
export type MatterType = (typeof MATTER_TYPES)[number];

/** 1–3, 7–9, 13–15, 19–21, 25–27 → Ghālib; 4–6, 10–12, 16–18, 22–24, 28–30 → Maghlūb. */
export function ghalibSide(result: number): GhalibSide {
  return Math.floor((result - 1) / 3) % 2 === 0 ? 'ghalib' : 'maghlub';
}

export interface GhalibResult {
  result: number;
  side: GhalibSide;
  trace: CalculationTrace;
}

/** result = reduce(H(name) + H(mother) + H(matter) + 20 + hijriDay, 30). */
export function ghalibWalMaghlub(
  yourName: string,
  motherName: string,
  matter: string,
  hijriDay: number,
  abjad: Record<string, number>,
  afterMaghrib = false
): GhalibResult {
  const a = textStep('yourName', yourName, abjad);
  const b = textStep('motherName', motherName, abjad);
  const m = textStep('matter', matter, abjad);
  const total = a.value + b.value + m.value + GHALIB_CONSTANT + hijriDay;
  const reduce = reduceStep(total, 30);
  const steps: TraceStep[] = [
    a,
    b,
    m,
    { kind: 'value', label: 'constant20', value: GHALIB_CONSTANT },
    { kind: 'value', label: 'hijriDay', value: hijriDay },
    { kind: 'subtotal', value: total, parts: [a.value, b.value, m.value, GHALIB_CONSTANT, hijriDay] },
    reduce,
    { kind: 'note', note: 'ghalibRange' },
    { kind: 'note', note: 'dependsOnHijriDay' },
  ];
  if (afterMaghrib) steps.push({ kind: 'note', note: 'afterMaghrib' });
  return { result: reduce.result, side: ghalibSide(reduce.result), trace: { system: abjadSystemOfMap(abjad), steps } };
}

// ------------------------------------------------------------------ free breakdowns for existing results

/** Abjad calculator: letters → total (no reduction). Uses the same engine as the result. */
export function abjadTotalTrace(text: string, abjad: Record<string, number>, total: number): CalculationTrace {
  return {
    system: abjadSystemOfMap(abjad),
    steps: [{ kind: 'value', label: 'abjadTotal', text: text.trim(), value: total, letters: letterBreakdown(text, abjad) }],
  };
}

/** Burj / "Who Am I?": name + mother's name = total → mod 12 → burj. Values come from the result itself. */
export function burjTrace(
  personName: string,
  motherName: string,
  personTotal: number,
  motherTotal: number,
  abjad: Record<string, number>
): CalculationTrace {
  const total = personTotal + motherTotal;
  // Letters come from the active table; show them only when they add up to the result's own value.
  const letters = (text: string, value: number) => {
    const l = letterBreakdown(text, abjad);
    return l.reduce((sum, x) => sum + x.value, 0) === value ? l : undefined;
  };
  return {
    system: abjadSystemOfMap(abjad),
    steps: [
      { kind: 'value', label: 'nameValue', text: personName.trim(), value: personTotal, letters: letters(personName, personTotal) },
      { kind: 'value', label: 'motherNameValue', text: motherName.trim(), value: motherTotal, letters: letters(motherName, motherTotal) },
      { kind: 'subtotal', value: total, parts: [personTotal, motherTotal] },
      reduceStep(total, 12),
      { kind: 'note', note: 'burjRange' },
    ],
  };
}
