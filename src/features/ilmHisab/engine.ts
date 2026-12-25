/**
 * Shared helpers for the classical ʿIlm al-Ḥisāb calculators (Asrār Plus).
 *
 * Abjad totals are NOT computed here: every calculator uses Asrār's one
 * engine (`calculateAbjadValue` in src/features/ilm-huruf/core.ts) with the
 * letter table the visitor selected (Mashriqi or Maghribi), so a name has the
 * same total on every page.
 */
import { calculateAbjadValue } from '@/src/features/ilm-huruf/core';
import { getLetterBreakdown, type LetterValue } from '@/src/features/calculator/lib/coreCalculations';

/** ((total − 1) mod n) + 1: a result in 1..n; exact multiples of n give n. */
export function reduceToRange(total: number, n: number): number {
  if (!Number.isInteger(n) || n < 1) throw new Error(`reduceToRange: n must be a positive integer, got ${n}`);
  if (!Number.isFinite(total) || total < 1) return n;
  return ((Math.trunc(total) - 1) % n) + 1;
}

/** The repeated-subtraction working for "show working": 555 → 456 → … → 60 (n = 99). */
export function reductionSteps(total: number, n: number): number[] {
  const out: number[] = [total];
  let t = total;
  while (t > n) {
    t -= n;
    out.push(t);
  }
  return out;
}

/** H(x): Asrār's Abjad total of `text` with the active table. */
export function abjadTotal(text: string, abjad: Record<string, number>): number {
  return calculateAbjadValue(text, abjad);
}

/** Letter → value list for the breakdown, from Asrār's existing helper. */
export function letterBreakdown(text: string, abjad: Record<string, number>): LetterValue[] {
  return getLetterBreakdown(text, abjad);
}
