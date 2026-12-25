/**
 * Server-side access to the bundled Tanzil quran-simple text.
 * Import only from server code (route handlers, tests): the JSON is ~1.3 MB
 * and must not end up in a client bundle.
 */
import data from './quran-simple.json';

export interface TanzilQuran {
  source: string;
  license: string;
  notice: string;
  surahs: string[][];
}

export const TANZIL: TanzilQuran = data as TanzilQuran;

// Tanzil's exact code points (shadda before the vowel, tatweel before the dagger alif).
export const BASMALA = '\u0628\u0650\u0633\u0652\u0645\u0650\u0020\u0627\u0644\u0644\u0651\u064e\u0647\u0650\u0020\u0627\u0644\u0631\u0651\u064e\u062d\u0652\u0645\u064e\u0640\u0670\u0646\u0650\u0020\u0627\u0644\u0631\u0651\u064e\u062d\u0650\u064a\u0645\u0650';

/** Āyāt of a sūrah (1-based), verbatim Tanzil text; null if out of range. */
export function surahAyat(n: number): string[] | null {
  if (!Number.isInteger(n) || n < 1 || n > 114) return null;
  return TANZIL.surahs[n - 1];
}
