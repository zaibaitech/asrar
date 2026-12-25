import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BASMALA, TANZIL, surahAyat } from './quran';
import { QURAN_META } from '@/src/features/calculator/lib/quranMeta';

const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), 'utf8');

describe('Tanzil quran-simple (bundled)', () => {
  it('has 114 sūrahs and 6,236 āyāt, matching QURAN_META counts', () => {
    expect(TANZIL.surahs).toHaveLength(114);
    expect(TANZIL.surahs.reduce((n, s) => n + s.length, 0)).toBe(6236);
    for (let s = 1; s <= 114; s++) expect(TANZIL.surahs[s - 1].length, `sūrah ${s}`).toBe(QURAN_META[s].totalAyahs);
  });

  it('keeps the Tanzil copyright notice and licence', () => {
    expect(TANZIL.notice).toContain('Tanzil Quran Text (Simple');
    expect(TANZIL.notice).toContain('PLEASE DO NOT REMOVE OR CHANGE THIS COPYRIGHT BLOCK');
    expect(TANZIL.notice).toContain('Creative Commons Attribution 3.0');
    expect(TANZIL.license).toBe('CC BY 3.0');
  });

  // Typed Arabic below is NFC (vowel before shadda); the Tanzil text keeps its own mark order,
  // so the spot-checks compare NFC forms and a separate check pins the verbatim order.
  function nfc(x: string): string;
  function nfc(x: string[]): string[];
  function nfc(x: string | string[]) {
    return Array.isArray(x) ? x.map((y) => y.normalize('NFC')) : x.normalize('NFC');
  }

  it('keeps Tanzil’s verbatim mark order (not normalized)', () => {
    expect(surahAyat(1)![0]).toBe(BASMALA);
    expect(surahAyat(1)![0]).toContain('\u0644\u0651\u064e'); // lām, shadda, fatḥa
    expect(surahAyat(1)![0]).not.toBe(surahAyat(1)![0].normalize('NFC'));
  });

  it('spot-checks 1:1, 2:255, 112:1–4 and 114:1 letter for letter', () => {
    expect(nfc(surahAyat(1)![0])).toBe(nfc('بِسْمِ اللَّهِ الرَّحْمَـٰنِ الرَّحِيمِ'));
    expect(nfc(surahAyat(2)![254]).startsWith(nfc('اللَّهُ لَا إِلَـٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ'))).toBe(true);
    expect(nfc(surahAyat(2)![254]).endsWith(nfc('وَهُوَ الْعَلِيُّ الْعَظِيمُ'))).toBe(true);
    expect(nfc(surahAyat(112)!)).toEqual(nfc([
      `${BASMALA} قُلْ هُوَ اللَّهُ أَحَدٌ`,
      'اللَّهُ الصَّمَدُ',
      'لَمْ يَلِدْ وَلَمْ يُولَدْ',
      'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
    ]));
    expect(nfc(surahAyat(114)![0])).toBe(nfc(`${BASMALA} قُلْ أَعُوذُ بِرَبِّ النَّاسِ`));
  });

  it('rejects out-of-range sūrahs', () => {
    expect(surahAyat(0)).toBeNull();
    expect(surahAyat(115)).toBeNull();
  });

  it('is never imported by client code (served per sūrah from a route)', () => {
    expect(read('app/api/quran/surah/[n]/route.ts')).toContain("from '@/src/data/tanzil/quran'");
    for (const f of ['src/features/ilmHisab/SurahText.tsx', 'src/features/ilmHisab/IlmHisabPages.tsx']) {
      expect(read(f)).not.toMatch(/tanzil\/quran/);
    }
  });
});
