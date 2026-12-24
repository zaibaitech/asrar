/**
 * The computed part of the dossier: letter-by-letter Abjad values, kabīr
 * totals, the Abjad comparison number and each name's element count.
 * Runs in the browser only; names never leave the device.
 *
 * - Values: the selected Abjad order (Maghribi or Mashriqi), same maps and
 *   normalisation as the calculator (src/utils/soulConnection.ts).
 * - Comparison number: calculateSoulNumber, (k1 + k2 + 7) mod 9, 0 -> 9.
 * - Elements: the classical 28-letter elemental table already used across
 *   the site (LETTER_ELEMENTS, src/components/hadad-summary/hadad-core.ts,
 *   7 letters per element, cycling Fire, Air, Water, Earth in abjad order). This
 *   table does NOT change with the Abjad order; it is the same for Maghribi
 *   and Mashriqi values (noted in the dossier and for the Islamic Scholar).
 *   Hamza seats, alif maqṣūra and tāʾ marbūṭa count as their base letter
 *   (LETTER_FORMS), as in the value maps.
 */
import { ABJAD_MAGHRIBI, ABJAD_MASHRIQI, LETTER_FORMS } from '@/src/lib/abjad-maps';
import { LETTER_ELEMENTS } from '@/src/components/hadad-summary/hadad-core';
import { urduToArabicLetters } from '@/src/lib/urduLetters';
import { calculateSoulNumber } from '@/src/utils/soulConnection';

export type ElementKey = 'fire' | 'air' | 'water' | 'earth';
export const ELEMENT_KEYS: readonly ElementKey[] = ['fire', 'air', 'water', 'earth'];
export type AbjadSystemName = 'Maghribi' | 'Mashriqi';

export interface LetterRow {
  letter: string;
  value: number;
  element: ElementKey | null;
}

export interface NameBreakdown {
  /** Display name (Latin or Arabic script, as typed). Only shown if the buyer keeps names on. */
  name: string;
  arabic: string;
  letters: LetterRow[];
  kabir: number;
  elements: Record<ElementKey, number>;
}

export interface DossierInput {
  person1: { name: string; arabicName: string };
  person2: { name: string; arabicName: string };
  system: AbjadSystemName;
}

export interface DossierData {
  person1: NameBreakdown;
  person2: NameBreakdown;
  system: AbjadSystemName;
  number: number;
  /** k1 + k2 + 7, shown in the working. */
  sum: number;
}

function breakdown(name: string, arabicName: string, map: Record<string, number>): NameBreakdown {
  const normalized = urduToArabicLetters(arabicName).replace(/[ًٌٍَُِّْ\s]/g, '');
  const letters: LetterRow[] = [];
  const elements: Record<ElementKey, number> = { fire: 0, air: 0, water: 0, earth: 0 };
  for (const ch of normalized) {
    const value = map[ch] || 0;
    if (!value) continue; // not an Abjad letter (punctuation, Latin): not counted, as in the calculator
    const base = LETTER_FORMS[ch] ?? ch;
    const el = (LETTER_ELEMENTS[base] as string | undefined)?.toLowerCase() as ElementKey | undefined;
    const element = el && (ELEMENT_KEYS as readonly string[]).includes(el) ? el : null;
    if (element) elements[element] += 1;
    letters.push({ letter: ch, value, element });
  }
  return { name, arabic: arabicName, letters, kabir: letters.reduce((s, l) => s + l.value, 0), elements };
}

export function computeDossier(input: DossierInput): DossierData {
  const map = input.system === 'Mashriqi' ? ABJAD_MASHRIQI : ABJAD_MAGHRIBI;
  const person1 = breakdown(input.person1.name, input.person1.arabicName, map);
  const person2 = breakdown(input.person2.name, input.person2.arabicName, map);
  return {
    person1,
    person2,
    system: input.system,
    number: calculateSoulNumber(person1.kabir, person2.kabir),
    sum: person1.kabir + person2.kabir + 7,
  };
}

/** Element(s) with the highest count (ties keep all). Empty for a name with no letters. */
export function dominantElements(counts: Record<ElementKey, number>): ElementKey[] {
  const max = Math.max(...ELEMENT_KEYS.map((k) => counts[k]));
  return max > 0 ? ELEMENT_KEYS.filter((k) => counts[k] === max) : [];
}

/** First word of a name (the cover shows first names only). */
export function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? '';
}

/** Sample input for the free preview: clearly marked sample names, never the visitor's. */
export const SAMPLE_INPUT: DossierInput = {
  person1: { name: 'Aḥmad', arabicName: 'أحمد' },
  person2: { name: 'Maryam', arabicName: 'مريم' },
  system: 'Maghribi',
};
