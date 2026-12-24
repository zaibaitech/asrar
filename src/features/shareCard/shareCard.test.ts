import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { rawTranslations } from '@/src/lib/translations';
import { LUNAR_MANSIONS } from '@/src/lib/lunarMansions';
import { getDayRulerInfo } from '@/src/lib/planetary';
import { calculateIstikhara } from '@/src/features/istikhara/calculations';
import {
  firstNameOf,
  mapBurjCard,
  mapCompatibilityCard,
  mapManzilCard,
  mapPlanetOfTheDayCard,
  type CardContext,
} from './mappers';
import { displayUrl, shareCardUrl, toolPathFor } from './links';
import { wrapLines } from './render';
import type { ShareCardData, ShareCardLang } from './types';

const LANGS: ShareCardLang[] = ['en', 'fr', 'ar', 'ur'];
const strings = (lang: ShareCardLang) =>
  ({ ...rawTranslations.en.shareCard, ...(rawTranslations[lang] as typeof rawTranslations.en).shareCard }) as typeof rawTranslations.en.shareCard;
// A catalog stub that "translates" everything, so ar/ur cards fill every optional line.
const ctxFor = (lang: ShareCardLang): CardContext => ({ lang, strings: strings(lang), tr: (en) => `«${en}»` });

const PERSON = 'Aminata Diallo';
const MOTHER = 'Khadijatou Sow';
const PERSON2 = 'Ousmane Ndiaye';
const DOB = '1990-04-17';

/** Every string the card can draw, plus its link. */
const cardText = (c: ShareCardData) => JSON.stringify(c);

function burjResult() {
  return { ...calculateIstikhara('أمينة', 'خديجة'), personName: PERSON, motherName: MOTHER };
}

const soul = {
  mode: 'soul-connection' as const,
  person1: { name: PERSON, arabicName: 'أمينة', kabir: 146 },
  person2: { name: PERSON2, arabicName: 'عثمان', kabir: 591 },
  soulNumber: 5,
  severity: 'green' as const,
  // fields a caller might pass along by mistake:
  motherName: MOTHER,
};

const astro = {
  mode: 'astrological' as const,
  person1: { name: PERSON, dob: DOB, sunSign: 'aries', moonSign: 'leo' },
  person2: { name: PERSON2, dob: '1988-11-02', sunSign: 'scorpio', moonSign: 'pisces' },
};

describe('share card mappers: privacy', () => {
  for (const lang of LANGS) {
    it(`${lang}: no card ever contains a mother's name, even with "show my first name" on`, () => {
      const cards = [
        mapBurjCard(burjResult(), ctxFor(lang), { showFirstName: true }),
        mapBurjCard(burjResult(), ctxFor(lang)),
        mapCompatibilityCard(soul, ctxFor(lang), { showFirstName: true }),
      ];
      for (const c of cards) {
        const text = cardText(c);
        expect(text).not.toContain(MOTHER);
        expect(text).not.toContain('Khadijatou');
        expect(text).not.toContain('خديجة');
        expect(text).not.toContain('motherName');
      }
    });

    it(`${lang}: names are off by default; the toggle shows only the user's own first name`, () => {
      const off = [mapBurjCard(burjResult(), ctxFor(lang)), mapCompatibilityCard(soul, ctxFor(lang))];
      for (const c of off) {
        expect(c.firstName).toBeUndefined();
        expect(cardText(c)).not.toContain('Aminata');
      }
      expect(mapBurjCard(burjResult(), ctxFor(lang), { showFirstName: true }).firstName).toBe('Aminata');
      const compat = mapCompatibilityCard(soul, ctxFor(lang), { showFirstName: true });
      expect(compat.firstName).toBe('Aminata');
      expect(cardText(compat)).not.toContain('Diallo');
      expect(cardText(compat)).not.toContain('Ousmane'); // never the second person
    });

    it(`${lang}: no birth date, Abjad total or location on any card`, () => {
      const r = burjResult();
      const cards = [
        mapBurjCard(r, ctxFor(lang), { showFirstName: true }),
      ];
      for (const c of cards) {
        const text = cardText(c);
        expect(text).not.toContain(DOB);
        expect(text).not.toContain('1988-11-02');
        expect(text).not.toContain(`"${r.combinedTotal}"`);
      }
    });
  }

  it('firstNameOf keeps only the first word', () => {
    expect(firstNameOf('  Aminata   Diallo ')).toBe('Aminata');
    expect(firstNameOf('')).toBeUndefined();
    expect(firstNameOf(undefined)).toBeUndefined();
  });
});

describe('share card link / QR URL', () => {
  const tools = ['burj', 'compatibility', 'planet_of_the_day', 'manazil'] as const;

  it('is the locale tool page + UTM only, for every tool and language', () => {
    for (const tool of tools) {
      for (const lang of LANGS) {
        const u = new URL(shareCardUrl(tool, lang));
        expect(u.origin).toBe('https://www.asrar.app');
        expect(u.pathname).toBe(toolPathFor(tool, lang));
        expect([...u.searchParams.keys()].sort()).toEqual(['utm_campaign', 'utm_content', 'utm_medium', 'utm_source']);
        expect(u.searchParams.get('utm_source')).toBe('whatsapp');
        expect(u.hash).toBe('');
      }
    }
  });

  it('locale paths: /ar, /fr, /ur versions of each tool', () => {
    expect(toolPathFor('burj', 'ar')).toBe('/ar/name-and-mother-burj');
    expect(toolPathFor('compatibility', 'ar')).toBe('/ar/compatibility');
    expect(toolPathFor('manazil', 'fr')).toBe('/fr/manazil');
    expect(toolPathFor('planet_of_the_day', 'ur')).toBe('/ur/planet-of-the-day');
    expect(toolPathFor('manazil', 'en')).toBe('/manazil');
    expect(displayUrl('manazil', 'ar')).toBe('asrar.app/ar/manazil');
  });

  it('a card built from a result with names never puts user input in its URL', () => {
    for (const lang of LANGS) {
      const cards = [
        mapBurjCard(burjResult(), ctxFor(lang), { showFirstName: true }),
        mapCompatibilityCard(soul, ctxFor(lang), { showFirstName: true }),
      ];
      for (const c of cards) {
        for (const bad of ['Aminata', 'Diallo', 'Khadijatou', 'Ousmane', DOB, '1990', 'aries', 'scorpio']) {
          expect(decodeURIComponent(c.url).toLowerCase()).not.toContain(bad.toLowerCase());
        }
      }
    }
  });
});

describe('share card direction and content', () => {
  it('ar and ur cards are RTL; en and fr are LTR', () => {
    const mansion = LUNAR_MANSIONS[0];
    for (const lang of LANGS) {
      const expected = lang === 'ar' || lang === 'ur' ? 'rtl' : 'ltr';
      expect(mapManzilCard(mansion, ctxFor(lang)).dir).toBe(expected);
      expect(mapPlanetOfTheDayCard(getDayRulerInfo(new Date('2026-12-25T12:00:00Z')), ctxFor(lang)).dir).toBe(expected);
      expect(mapBurjCard(burjResult(), ctxFor(lang)).dir).toBe(expected);
      expect(mapCompatibilityCard(soul, ctxFor(lang)).dir).toBe(expected);
    }
  });

  it('Arabic/Urdu cards use Arabic script for the main lines (no English fallback)', () => {
    const noTr = (lang: ShareCardLang): CardContext => ({ lang, strings: strings(lang) }); // catalog not loaded
    for (const lang of ['ar', 'ur'] as const) {
      const cards = [
        mapManzilCard(LUNAR_MANSIONS[3], noTr(lang)),
        mapPlanetOfTheDayCard({ planet: 'Venus', dayName: 'Friday', element: 'water' }, noTr(lang)),
        mapBurjCard(burjResult(), noTr(lang)),
        mapCompatibilityCard(soul, noTr(lang)),
      ];
      for (const c of cards) {
        for (const field of [c.toolName, c.eyebrow, c.headline, c.subline, c.disclaimer, c.scanLabel]) {
          if (field) expect(field, `${lang} ${c.tool}: ${field}`).toMatch(/[\u0600-\u06FF]/);
        }
        // optional result text: dropped instead of shown in English when untranslated
        if (lang === 'ur' && c.reflection) expect(c.reflection).toMatch(/[\u0600-\u06FF]/);
      }
    }
  });

  it('Friday = Venus card', () => {
    const c = mapPlanetOfTheDayCard({ planet: 'Venus', dayName: 'Friday', element: 'water' }, ctxFor('ar'));
    expect(c.headline).toBe('الزهرة');
    expect(c.subline).toBe('الجمعة · الماء');
    expect(c.symbol).toBe('♀');
  });

  it('watermark is on by default (free) and can be turned off (Plus)', () => {
    expect(mapManzilCard(LUNAR_MANSIONS[0], ctxFor('en')).showWatermark).toBe(true);
    expect(mapManzilCard(LUNAR_MANSIONS[0], { ...ctxFor('en'), showWatermark: false }).showWatermark).toBe(false);
  });

  it('reflection wording, not prediction (all languages)', () => {
    for (const lang of LANGS) {
      const s = strings(lang);
      const all = JSON.stringify(s).toLowerCase();
      for (const bad of ['fate', 'destin', 'verdict', 'prediction:', 'قدرك', 'مصيرك', 'تقدیر']) expect(all).not.toContain(bad);
    }
    expect(strings('ar').cardLabel).toBe('بطاقة تأمّل');
  });
});

describe('scholar review (Dec 2026)', () => {
  it('no sunSigns string in any locale', () => {
    for (const lang of LANGS) expect((strings(lang) as Record<string, unknown>).sunSigns).toBeUndefined();
  });

  it('the compatibility card is Name Comparison (Abjad) only: the mapper refuses a birth-date result', () => {
    const src = readFileSync(join(__dirname, 'mappers.ts'), 'utf8');
    expect(src).toMatch(/export function mapCompatibilityCard\(result: SoulCardInput,/);
    expect(src).not.toMatch(/AstroCardInput|sunSign/);
    // A birth-date result that slips through anyway never shows zodiac names.
    const c = mapCompatibilityCard(astro as never, ctxFor('en'));
    for (const bad of ['Aries', 'Scorpio', '♈', '♏', 'Sun signs']) expect(cardText(c)).not.toContain(bad);
  });

  it('the birth-date result shows only Save this profile, no share card button', () => {
    const panel = readFileSync(join(__dirname, '../compatibility/CompatibilityPanel.tsx'), 'utf8');
    const astroBlock = panel.slice(panel.indexOf('<AstrologicalCompatibilityView'), panel.indexOf(') : divineNameResult ?'));
    expect(astroBlock).toContain('<ResultShareActions');
    expect(astroBlock).not.toMatch(/build=|mapCompatibilityCard/);
    const soulBlock = panel.slice(panel.indexOf('<SoulConnectionView'), panel.indexOf(') : astrologicalResult ?'));
    expect(soulBlock).toMatch(/build=\{\(ctx, opts\) => mapCompatibilityCard\(soulConnectionResult/);
    expect(panel).toMatch(/\{build && <ShareCardActions/);
  });

  it('Abjad-based wording for the compatibility number and the tool names', () => {
    expect(mapCompatibilityCard({ ...soul, soulNumber: 99 } as never, ctxFor('en')).headline).toBe('Abjad comparison number 99');
    expect(strings('en').tools.compatibility).toBe('Name Comparison');
    expect(strings('ar').tools.compatibility).toBe('مقارنة الأسماء');
    expect(strings('ur').tools.planetOfTheDay).toBe('آج کا سیارہ (روایتی)');
    expect(strings('fr').tools.planetOfTheDay).toBe('Planète du jour (Patrimoine)');
  });
});

describe('wrapLines', () => {
  const measure = (s: string) => s.length * 10;
  it('wraps on words and ellipsizes overflow', () => {
    expect(wrapLines(measure, 'one two three four', 100, 3)).toEqual(['one two', 'three four']);
    const out = wrapLines(measure, 'aaaa bbbb cccc dddd eeee', 90, 2);
    expect(out).toHaveLength(2);
    expect(out[1].endsWith('…')).toBe(true);
  });
});

describe('share card source guards', () => {
  const root = join(__dirname, '../../..');
  const src = (f: string) => readFileSync(join(root, f), 'utf8');

  it('mappers never read motherName', () => {
    expect(src('src/features/shareCard/mappers.ts')).not.toMatch(/\.motherName|mother_name/);
    expect(src('src/features/shareCard/render.ts')).not.toMatch(/motherName|mother_name/);
  });

  it('QR is generated locally (no third-party QR service)', () => {
    for (const f of ['render.ts', 'ShareCardActions.tsx', 'links.ts']) {
      const s = src(`src/features/shareCard/${f}`);
      expect(s).not.toMatch(/qrserver|chart\.googleapis|quickchart/);
      expect(s).not.toMatch(/fetch\(/);
    }
  });

  it('new Arabic strings never use «عنصري / عنصرية / عناصري»', () => {
    const ar = JSON.stringify([rawTranslations.ar.shareCard, rawTranslations.ar.savedProfiles]);
    expect(ar).not.toMatch(/عنصري|عنصرية|عناصري/);
  });
});
