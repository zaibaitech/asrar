/**
 * General Arabic text abjad analysis — the core of the "Calculator" feature.
 * Per-letter elemental classification, the sirr/wusta/kamal/bast secondary
 * values, and letter-frequency analytics, layered on the core Kabīr/Ṣaghīr
 * math plus zodiac/divine-name/sacred-number correspondences.
 */

import { ABJAD_MAGHRIBI } from './abjadMaps';
import { abjadSystemOfMap, getAbjadMap, type AbjadSystemKey } from '../../../lib/abjad-maps';
import { calculateHadadKabir, calculateSaghir, calculateBurj, normalizeArabic } from './coreCalculations';
import { zodiacFromBurjIndex, type ZodiacIdentity } from './zodiac';
import { nearestDivineNames, type DivineName } from './divineNames';
import { nearestSacred, type SacredMatch } from './sacred';
import { ARCHETYPES, ELEMENT_GUIDANCE, BEST_TIME, POWER_DAY, type Archetype } from './calculatorContent';

export type ElementType = 'fire' | 'water' | 'air' | 'earth';

export const ELEMENT_EMOJI: Record<ElementType, string> = {
  fire: '🔥',
  water: '💧',
  air: '🌬️',
  earth: '🌍',
};

/**
 * Maghribi elemental classification — 7 letters per element (ʿIlm al-Ḥurūf).
 * Tāʾ marbūṭa (ة) counts as hāʾ (ه = 5, Fire), as it is pronounced when stopping (Islamic Scholar, Dec 2026).
 */
const LETTER_ELEMENTS: Record<string, ElementType> = {
  ا: 'fire', أ: 'fire', إ: 'fire', آ: 'fire', ه: 'fire', ة: 'fire', ط: 'fire', م: 'fire', ف: 'fire', ش: 'fire', ذ: 'fire',
  ب: 'air', و: 'air', ؤ: 'air', ي: 'air', ى: 'air', ئ: 'air', ن: 'air', ض: 'air', ظ: 'air', غ: 'air',
  ج: 'water', ز: 'water', ك: 'water', س: 'water', ق: 'water', ث: 'water', خ: 'water',
  د: 'earth', ح: 'earth', ل: 'earth', ع: 'earth', ر: 'earth', ص: 'earth', ت: 'earth',
};

function elementOfLetter(ch: string): ElementType {
  return LETTER_ELEMENTS[ch] ?? 'earth';
}

/** Ḥadad remainder → element. 0=Water, 1=Fire, 2=Earth, 3=Air. */
function hadathToElement(r: number): ElementType {
  return (['water', 'fire', 'earth', 'air'] as const)[r] ?? 'water';
}

export interface LetterFrequencyEntry {
  letter: string;
  count: number;
  value: number;
  element: ElementType;
}

export interface ElementalComposition {
  counts: Record<ElementType, number>;
  percents: Record<ElementType, number>;
  totalLetters: number;
  dominantElement: ElementType | null;
  weakestElement: ElementType | null;
  dominantElements: ElementType[];
  weakestElements: ElementType[];
  balanceScore: number;
}

export interface TextProfile {
  normalizedText: string;
  /** The Abjad system the profile was computed with (the app-wide choice). */
  system: AbjadSystemKey;
  kabir: number;
  saghir: number;
  hadad: number;
  element: ElementType;
  burjIndex: number;
  zodiac: ZodiacIdentity | null;
  sirr: number;
  wusta: number;
  kamal: number;
  bast: number;
  elemental: ElementalComposition;
  letterFrequency: LetterFrequencyEntry[];
}

function analyzeElementalComposition(text: string, abjad: Record<string, number>): { composition: ElementalComposition; frequencies: LetterFrequencyEntry[] } {
  const letterMap = new Map<string, { count: number; value: number; element: ElementType }>();

  for (const char of text) {
    if (!LETTER_ELEMENTS[char]) continue;
    const value = abjad[char] ?? 0;
    const element = elementOfLetter(char);
    const existing = letterMap.get(char);
    letterMap.set(char, existing ? { ...existing, count: existing.count + 1 } : { count: 1, value, element });
  }

  const frequencies: LetterFrequencyEntry[] = Array.from(letterMap.entries())
    .map(([letter, data]) => ({ letter, ...data }))
    .sort((a, b) => b.count - a.count);

  const counts: Record<ElementType, number> = { fire: 0, water: 0, air: 0, earth: 0 };
  let totalLetters = 0;
  for (const f of frequencies) {
    counts[f.element] += f.count;
    totalLetters += f.count;
  }

  const pct = (n: number) => (totalLetters > 0 ? Math.round((n / totalLetters) * 100) : 0);
  const percents: Record<ElementType, number> = {
    fire: pct(counts.fire),
    water: pct(counts.water),
    air: pct(counts.air),
    earth: pct(counts.earth),
  };

  const ranked = (Object.entries(percents) as [ElementType, number][]).sort((a, b) => b[1] - a[1]);
  const dominantElement = totalLetters > 0 ? ranked[0][0] : null;
  const weakestElement = totalLetters > 0 ? ranked.find(([, p]) => p === 0)?.[0] ?? null : null;

  const maxPct = ranked[0]?.[1] ?? 0;
  const minPct = ranked[ranked.length - 1]?.[1] ?? 0;
  const dominantElements = totalLetters > 0 ? ranked.filter(([, p]) => p === maxPct).map(([el]) => el) : [];
  const weakestElements = totalLetters > 0 ? ranked.filter(([, p]) => p === minPct).map(([el]) => el) : [];

  // Balance score: 100 when all four elements sit at the ideal 25% share, falling
  // off with their standard deviation from that ideal (0 when one element is 100%).
  const ideal = 25;
  const variance = Object.values(percents).reduce((sum, p) => sum + (p - ideal) ** 2, 0) / 4;
  const balanceScore = totalLetters > 0 ? Math.max(0, Math.min(100, Math.round(100 - Math.sqrt(variance) * 2.3))) : 0;

  return {
    composition: {
      counts,
      percents,
      totalLetters,
      dominantElement,
      weakestElement,
      dominantElements,
      weakestElements,
      balanceScore,
    },
    frequencies,
  };
}

export function analyzeText(rawText: string, abjad: Record<string, number> = ABJAD_MAGHRIBI): TextProfile | null {
  const normalizedText = normalizeArabic(rawText);
  if (!normalizedText) return null;

  const kabir = calculateHadadKabir(normalizedText, abjad);
  const saghir = calculateSaghir(kabir);
  const hadad = kabir % 4;
  const element = hadathToElement(hadad);
  const burjIndex = calculateBurj(kabir);
  const zodiac = zodiacFromBurjIndex(burjIndex);

  const { composition, frequencies } = analyzeElementalComposition(normalizedText, abjad);

  return {
    normalizedText,
    system: abjadSystemOfMap(abjad),
    kabir,
    saghir,
    hadad,
    element,
    burjIndex,
    zodiac,
    sirr: kabir - saghir,
    wusta: Math.floor((kabir + saghir) / 2),
    kamal: kabir + saghir,
    bast: kabir * saghir,
    elemental: composition,
    letterFrequency: frequencies,
  };
}

// ============================================================================
// TYPE-SPECIFIC INSIGHTS (Name / Phrase / Dhikr)
// ============================================================================

export interface NameInsights {
  archetype: Archetype;
  guidance: (typeof ELEMENT_GUIDANCE)[ElementType];
  divineNameMatches: (DivineName & { distance: number })[];
  dhikrCounts: number[];
  bestTime: (typeof BEST_TIME)[ElementType];
  powerDay: (typeof POWER_DAY)[ElementType];
}

export function computeNameInsights(profile: TextProfile): NameInsights {
  const dhikrCounts = [33, 99];
  dhikrCounts.push(profile.saghir);
  if (profile.kabir <= 1000 && profile.kabir !== profile.saghir) dhikrCounts.push(profile.kabir);

  return {
    archetype: ARCHETYPES[profile.saghir] ?? ARCHETYPES[1],
    guidance: ELEMENT_GUIDANCE[profile.element],
    divineNameMatches: nearestDivineNames(profile.kabir, 3, getAbjadMap(profile.system)),
    dhikrCounts,
    bestTime: BEST_TIME[profile.element],
    powerDay: POWER_DAY[profile.element],
  };
}

export interface PhraseInsights {
  repeatedLetters: LetterFrequencyEntry[];
  sacredMatch: SacredMatch | null;
}

/** Only surfaced when within 10 of a sacred number. */
export function computePhraseInsights(profile: TextProfile): PhraseInsights {
  const repeatedLetters = profile.letterFrequency.filter((f) => f.count > 1).slice(0, 3);
  const match = nearestSacred(profile.kabir);
  return { repeatedLetters, sacredMatch: match.distance <= 10 ? match : null };
}

export function computeDhikrCounts(profile: TextProfile): { valueBased: number | null; traditional: number[] } {
  return { valueBased: profile.saghir <= 313 ? profile.saghir : null, traditional: [33, 99, 100] };
}
