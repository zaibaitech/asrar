import { describe, expect, it } from 'vitest';
import { ABJAD_MAGHRIBI, ABJAD_MASHRIQI } from '@/src/lib/abjad-maps';
import { calculateAbjadValue } from '@/src/features/ilm-huruf/core';
import { calculateIstikhara } from '@/src/features/istikhara/calculations';
import { DIVINE_NAMES, divineNameAbjadValue } from '@/src/data/divine-names';
import { abjadTotal, reduceToRange, reductionSteps } from './engine';
import { hijriDayNow, hijriDayOfMonth, parseLocalDate } from './hijriDay';
import { gregorianToHijri } from '@/src/lib/ikhtiyarat/hijri';
import {
  INTENTION_CHIPS,
  burjTrace,
  ghalibSide,
  ghalibWalMaghlub,
  greatestName,
  surahForNeed,
} from './calculators';

const M = ABJAD_MASHRIQI;
const G = ABJAD_MAGHRIBI;
const SYSTEMS = [
  ['mashriqi', M],
  ['maghribi', G],
] as const;

describe('engine: Asrār reference totals (both systems)', () => {
  const ref: [string, number, number][] = [
    ['محمد', 92, 92],
    ['فاطمة', 135, 135],
    ['علي', 110, 110],
    ['حواء', 15, 15],
    ['عائشة', 386, 1086],
    ['آمنة', 96, 96],
    ['عبد الله', 142, 142],
    ['مريم', 290, 290],
    ['الزواج', 48, 48],
    ['السفر', 371, 611],
    ['العمل', 171, 171],
    ['قضية', 915, 205],
  ];
  it.each(ref)('%s = %i (Mashriqi) / %i (Maghribi)', (text, mash, magh) => {
    expect(abjadTotal(text, M)).toBe(mash);
    expect(abjadTotal(text, G)).toBe(magh);
    expect(abjadTotal(text, M)).toBe(calculateAbjadValue(text, M));
    expect(abjadTotal(text, G)).toBe(calculateAbjadValue(text, G));
  });

  it('reduceToRange: exact multiples give n, otherwise ((t-1) mod n) + 1', () => {
    expect(reduceToRange(99, 99)).toBe(99);
    expect(reduceToRange(198, 99)).toBe(99);
    expect(reduceToRange(114, 114)).toBe(114);
    expect(reduceToRange(30, 30)).toBe(30);
    expect(reduceToRange(1, 30)).toBe(1);
    expect(reduceToRange(31, 30)).toBe(1);
    expect(reduceToRange(555, 99)).toBe(60);
  });

  it('reductionSteps shows the subtraction working', () => {
    expect(reductionSteps(555, 99)).toEqual([555, 456, 357, 258, 159, 60]);
    expect(reductionSteps(99, 99)).toEqual([99]);
    expect(reductionSteps(285, 114)).toEqual([285, 171, 57]);
  });
});

describe('consistency with the existing Burj calculation', () => {
  const pairs: [string, string][] = [
    ['محمد', 'فاطمة'],
    ['علي', 'حواء'],
    ['عائشة', 'آمنة'],
    ['عبد الله', 'مريم'],
  ];
  for (const [sys, table] of SYSTEMS) {
    it.each(pairs)(`${sys}: %s + %s totals match calculateIstikhara`, (a, b) => {
      const ist = calculateIstikhara(a, b, table);
      const g = greatestName(a, b, table);
      const steps = g.trace.steps.filter((s) => s.kind === 'value');
      expect(steps[0].value).toBe(ist.personTotal);
      expect(steps[1].value).toBe(ist.motherTotal);
      const bt = burjTrace(a, b, ist.personTotal, ist.motherTotal, table);
      const reduce = bt.steps.find((s) => s.kind === 'reduce');
      expect(reduce && reduce.kind === 'reduce' && reduce.result).toBe(ist.burujRemainder);
      expect(bt.system).toBe(sys);
    });
  }
});

describe('4.1 Greatest Name', () => {
  const vectors: [string, string, 'mashriqi' | 'maghribi', number, number, string, number, number][] = [
    ['محمد', 'فاطمة', 'mashriqi', 555, 60, 'الْمُحْيِي', 68, 3740],
    ['محمد', 'فاطمة', 'maghribi', 555, 60, 'الْمُحْيِي', 68, 3740],
    ['علي', 'حواء', 'mashriqi', 453, 57, 'الْمُحْصِي', 148, 8140],
    ['علي', 'حواء', 'maghribi', 453, 57, 'الْمُحْصِي', 118, 6490],
    ['عائشة', 'آمنة', 'mashriqi', 810, 18, 'الْفَتَّاح', 489, 26895],
    ['عائشة', 'آمنة', 'maghribi', 1510, 25, 'الْمُذِلّ', 770, 42350],
    ['عبد الله', 'مريم', 'mashriqi', 760, 67, 'اَلاَحَد', 13, 715],
    ['عبد الله', 'مريم', 'maghribi', 760, 67, 'اَلاَحَد', 13, 715],
  ];
  it.each(vectors)('%s + %s (%s): total %i → %i %s, root %i, count %i', (a, b, sys, total, pos, arabic, root, count) => {
    const r = greatestName(a, b, sys === 'mashriqi' ? M : G);
    const sub = r.trace.steps.find((s) => s.kind === 'subtotal');
    expect(sub && sub.value).toBe(total);
    expect(r.position).toBe(pos);
    expect(r.name.number).toBe(pos);
    expect(r.name.arabic).toBe(arabic);
    expect(r.rootValue).toBe(root);
    expect(r.recitationCount).toBe(count);
    expect(r.trace.system).toBe(sys);
  });

  it('positions 1..99 all resolve to DIVINE_NAMES; count = divineNameAbjadValue × 55 in both systems', () => {
    for (let p = 1; p <= 99; p++) expect(DIVINE_NAMES.some((n) => n.number === p), `position ${p}`).toBe(true);
    // Drive every position by choosing a name total; the mother name is fixed.
    for (const [, table] of SYSTEMS) {
      const base = abjadTotal('مريم', table) + 328;
      const seen = new Set<number>();
      for (let k = 0; k < 99; k++) {
        // ا = 1 in both tables, so k alifs add k.
        const r = greatestName('ب' + 'ا'.repeat(k), 'مريم', table);
        seen.add(r.position);
        expect(r.position).toBe(reduceToRange(2 + k + base, 99));
        expect(r.recitationCount).toBe(divineNameAbjadValue(r.name.arabic, table) * 55);
      }
      expect(seen.size).toBe(99);
    }
  });
});

describe('4.2 Sūrah for a Need', () => {
  const vectors: [string, string, number, string, 'mashriqi' | 'maghribi', number, number][] = [
    ['محمد', 'فاطمة', 10, 'الزواج', 'mashriqi', 285, 57],
    ['محمد', 'فاطمة', 10, 'الزواج', 'maghribi', 285, 57],
    ['علي', 'حواء', 1, 'السفر', 'mashriqi', 497, 41],
    ['علي', 'حواء', 1, 'السفر', 'maghribi', 737, 53],
    ['عائشة', 'آمنة', 10, 'الزواج', 'mashriqi', 540, 84],
    ['عائشة', 'آمنة', 10, 'الزواج', 'maghribi', 1240, 100],
  ];
  it.each(vectors)('%s + %s, day %i, %s (%s): %i → sūrah %i', (a, b, day, intention, sys, total, surah) => {
    const r = surahForNeed(a, b, day, intention, sys === 'mashriqi' ? M : G);
    const sub = r.trace.steps.find((s) => s.kind === 'subtotal');
    expect(sub && sub.value).toBe(total);
    expect(r.surah).toBe(surah);
    expect(r.meta).toBeTruthy();
  });

  it('boundaries: reduces mod 114 (not 144) and exact multiples give 114', () => {
    // محمد + فاطمة = 227 (both systems); 227 + day 1 + intention value v
    const r = surahForNeed('محمد', 'فاطمة', 1, 'ب'.repeat(1), M); // 227 + 1 + 2 = 230 → 2
    expect(r.surah).toBe(2);
    const exact = surahForNeed('محمد', 'فاطمة', 1, 'ي'.repeat(11) + 'ب', M); // 227+1+110+2 = 340 → 112
    expect(exact.surah).toBe(112);
    const multiple = surahForNeed('محمد', 'فاطمة', 1, 'ي'.repeat(11) + 'ب' + 'ب', M); // 342 = 3 × 114 → 114
    expect(multiple.surah).toBe(114);
  });

  it('intention chips: the listed Arabic set, no health/healing chips', () => {
    expect(INTENTION_CHIPS).toHaveLength(14);
    for (const bad of ['الشفاء', 'الصحة', 'المرض', 'العلاج']) expect(INTENTION_CHIPS).not.toContain(bad);
  });
});

describe('4.3 Ghālib wal-Maghlūb', () => {
  const vectors: [string, string, string, number, 'mashriqi' | 'maghribi', number, number, 'ghalib' | 'maghlub'][] = [
    ['محمد', 'فاطمة', 'العمل', 15, 'mashriqi', 433, 13, 'ghalib'],
    ['محمد', 'فاطمة', 'العمل', 15, 'maghribi', 433, 13, 'ghalib'],
    ['عائشة', 'آمنة', 'العمل', 15, 'mashriqi', 688, 28, 'maghlub'],
    ['عائشة', 'آمنة', 'العمل', 15, 'maghribi', 1388, 8, 'ghalib'],
    ['علي', 'حواء', 'قضية', 3, 'mashriqi', 1063, 13, 'ghalib'],
    ['علي', 'حواء', 'قضية', 3, 'maghribi', 353, 23, 'maghlub'],
  ];
  it.each(vectors)('%s + %s, %s, day %i (%s): %i → %i %s', (a, b, matter, day, sys, total, result, side) => {
    const r = ghalibWalMaghlub(a, b, matter, day, sys === 'mashriqi' ? M : G);
    const sub = r.trace.steps.find((s) => s.kind === 'subtotal');
    expect(sub && sub.value).toBe(total);
    expect(r.result).toBe(result);
    expect(r.side).toBe(side);
    expect(r.trace.steps.some((s) => s.kind === 'note' && s.note === 'dependsOnHijriDay')).toBe(true);
  });

  it('all 30 results map to the right side', () => {
    const ghalib = [1, 2, 3, 7, 8, 9, 13, 14, 15, 19, 20, 21, 25, 26, 27];
    for (let n = 1; n <= 30; n++) expect(ghalibSide(n), String(n)).toBe(ghalib.includes(n) ? 'ghalib' : 'maghlub');
  });
});

describe('Hijri day helper', () => {
  it('day of month is 1–30 from Umm al-Qura, using the local calendar day', () => {
    const d = parseLocalDate('2026-12-25')!;
    expect(d.getDate()).toBe(25);
    expect(hijriDayOfMonth(d)).toBe(gregorianToHijri(new Date(2026, 11, 25, 12)).day);
    const day = hijriDayOfMonth(d);
    expect(day).toBeGreaterThanOrEqual(1);
    expect(day).toBeLessThanOrEqual(30);
  });
  it('after Maghrib counts the next civil day', () => {
    const now = new Date(2026, 11, 25, 19, 30);
    expect(hijriDayNow(now, true)).toBe(hijriDayOfMonth(new Date(2026, 11, 26, 12)));
    expect(hijriDayNow(now, false)).toBe(hijriDayOfMonth(new Date(2026, 11, 25, 12)));
  });
  it('rejects malformed date strings', () => {
    expect(parseLocalDate('25/12/2026')).toBeNull();
  });
});
