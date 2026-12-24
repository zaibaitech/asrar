/**
 * Result -> ShareCardData, one mapper per tool.
 *
 * PRIVACY RULES (tested in mappers.test.ts):
 * - A mother's name is never read into the card, in any mode.
 * - Personal names are left out unless the user turned on "show my first
 *   name"; then only the first word of the user's OWN name is used (the
 *   Burj person, or person 1 in Compatibility), never a mother's name,
 *   never the second person.
 * - Birth dates, locations and Abjad totals never go on the card.
 * - The link comes from shareCardUrl(): fixed tool + language + source.
 *
 * Arabic/Urdu result texts come from the reviewed UI catalogs (`tr`); when
 * a text has no translation the line is left off instead of showing English.
 */
import { rawTranslations } from '@/src/lib/translations';
import type { ShareSource } from '@/src/lib/shareUrl';
import { SOUL_CONNECTION_ARCHETYPES } from '@/src/constants/soulConnectionArchetypes';
import type { IstikharaCalculationResult } from '@/src/features/istikhara/types';
import type { SoulConnectionResult, AstrologicalCompatibility } from '@/src/types/compatibility';
import type { DayRulerInfo } from '@/src/lib/planetary/types';
import type { LunarMansion } from '@/src/lib/lunarMansions';
import { shareCardUrl } from './links';
import { DAYS, ELEMENTS, ELEMENT_EMOJI, PLANETS, PLANET_GLYPHS, TOOL_ACCENT, ZODIAC, ZODIAC_GLYPHS, zodiacIndex } from './terms';
import type { ShareCardData, ShareCardLang, ShareCardTool } from './types';

export type ShareCardStrings = (typeof rawTranslations)['en']['shareCard'];

/** Catalog lookup: English source text -> Arabic/Urdu, or undefined. */
export type Translate = (en: string) => string | undefined;

export interface CardContext {
  lang: ShareCardLang;
  strings: ShareCardStrings;
  /** Reviewed catalog for ar/ur (unused for en/fr). */
  tr?: Translate;
  showWatermark?: boolean;
  source?: ShareSource;
}

export interface NameOption {
  /** Only honoured when the user switched it on in the card dialog. */
  showFirstName?: boolean;
}

export const isRtlLang = (lang: ShareCardLang) => lang === 'ar' || lang === 'ur';

/** Pick the text for the card language. ar falls back to the catalog; ur uses the catalog only. */
export function localized(ctx: CardContext, text: { en: string; fr?: string; ar?: string }): string | undefined {
  switch (ctx.lang) {
    case 'en':
      return text.en;
    case 'fr':
      return text.fr ?? undefined;
    case 'ar':
      return text.ar ?? ctx.tr?.(text.en);
    case 'ur':
      return ctx.tr?.(text.en);
  }
}

/** First word of the user's own name, trimmed (max 24 characters). Exported for tests. */
export function firstNameOf(name: string | undefined | null): string | undefined {
  const first = (name ?? '').trim().split(/\s+/)[0] ?? '';
  return first ? first.slice(0, 24) : undefined;
}

const fill = (tpl: string, vars: Record<string, string | number>) =>
  tpl.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));

function base(tool: ShareCardTool, ctx: CardContext, toolName: string): Omit<ShareCardData, 'headline'> {
  return {
    tool,
    lang: ctx.lang,
    dir: isRtlLang(ctx.lang) ? 'rtl' : 'ltr',
    toolName,
    eyebrow: ctx.strings.cardLabel,
    disclaimer: ctx.strings.disclaimer,
    scanLabel: ctx.strings.scanToTry,
    url: shareCardUrl(tool, ctx.lang, ctx.source ?? 'whatsapp'),
    showWatermark: ctx.showWatermark ?? true,
    accent: TOOL_ACCENT[tool],
  };
}

const elementDescription = (ctx: CardContext, el: keyof typeof ELEMENTS) =>
  localized(ctx, {
    en: rawTranslations.en.planetary.elementDescriptions[el],
    fr: rawTranslations.fr.planetary.elementDescriptions[el],
    ar: rawTranslations.ar.planetary?.elementDescriptions?.[el],
  });

/* -------------------------------- Burj -------------------------------- */

/** Only the fields a Burj card may use. A mother's name is deliberately absent. */
export type BurjCardInput = Pick<IstikharaCalculationResult, 'burujRemainder' | 'personName' | 'burjNameEn'> & {
  burujProfile: Pick<IstikharaCalculationResult['burujProfile'], 'element'>;
};

export function mapBurjCard(result: BurjCardInput, ctx: CardContext, opts: NameOption = {}): ShareCardData {
  const idxFromName = zodiacIndex(result.burjNameEn);
  const idx = idxFromName >= 0 ? idxFromName : Math.min(11, Math.max(0, (result.burujRemainder || 1) - 1));
  const sign = ZODIAC[idx];
  const el = result.burujProfile.element;
  return {
    ...base('burj', ctx, ctx.strings.tools.burj),
    headline: sign[ctx.lang],
    arabic: ctx.lang === 'ar' ? undefined : sign.ar,
    subline: `${ctx.strings.elementLabel}: ${ELEMENTS[el][ctx.lang]} ${ELEMENT_EMOJI[el]}`,
    reflection: elementDescription(ctx, el),
    symbol: ZODIAC_GLYPHS[idx],
    firstName: opts.showFirstName ? firstNameOf(result.personName) : undefined,
  };
}

/* ---------------------------- Compatibility ---------------------------- */

export type SoulCardInput = Pick<SoulConnectionResult, 'mode' | 'soulNumber'> & {
  person1: Pick<SoulConnectionResult['person1'], 'name'>;
};
export type AstroCardInput = Pick<AstrologicalCompatibility, 'mode'> & {
  person1: Pick<AstrologicalCompatibility['person1'], 'name' | 'sunSign'>;
  person2: Pick<AstrologicalCompatibility['person2'], 'sunSign'>;
};

export function mapCompatibilityCard(result: SoulCardInput | AstroCardInput, ctx: CardContext, opts: NameOption = {}): ShareCardData {
  const common = base('compatibility', ctx, ctx.strings.tools.compatibility);
  const firstName = opts.showFirstName ? firstNameOf(result.person1.name) : undefined;
  if (result.mode === 'soul-connection') {
    const n = result.soulNumber;
    const arch = SOUL_CONNECTION_ARCHETYPES[n];
    const title = arch ? localized(ctx, arch.title) : undefined;
    return {
      ...common,
      headline: title ?? fill(ctx.strings.soulNumber, { n }),
      subline: title ? fill(ctx.strings.soulNumber, { n }) : undefined,
      reflection: arch ? localized(ctx, arch.oneLine) : undefined,
      symbol: String(n),
      firstName,
    };
  }
  const i1 = zodiacIndex(result.person1.sunSign);
  const i2 = zodiacIndex(result.person2.sunSign);
  const sign = (i: number) => (i >= 0 ? ZODIAC[i][ctx.lang] : '');
  return {
    ...common,
    headline: `${sign(i1)} · ${sign(i2)}`,
    subline: ctx.strings.sunSigns,
    symbol: `${i1 >= 0 ? ZODIAC_GLYPHS[i1] : ''}${i2 >= 0 ? ZODIAC_GLYPHS[i2] : ''}` || '✨',
    firstName,
  };
}

/* ----------------------------- Planet of the day ----------------------------- */

export type PlanetCardInput = Pick<DayRulerInfo, 'planet' | 'dayName' | 'element'>;

export function mapPlanetOfTheDayCard(info: PlanetCardInput, ctx: CardContext): ShareCardData {
  const planet = PLANETS[info.planet] ?? { en: info.planet, fr: info.planet, ar: info.planet, ur: info.planet };
  const day = DAYS[info.dayName]?.[ctx.lang] ?? info.dayName;
  const el = info.element as keyof typeof ELEMENTS;
  return {
    ...base('planet_of_the_day', ctx, ctx.strings.tools.planetOfTheDay),
    headline: planet[ctx.lang],
    arabic: ctx.lang === 'ar' ? undefined : planet.ar,
    subline: `${day} · ${ELEMENTS[el]?.[ctx.lang] ?? ''}`,
    reflection: ELEMENTS[el] ? elementDescription(ctx, el) : undefined,
    symbol: PLANET_GLYPHS[info.planet] ?? '✦',
  };
}

/* -------------------------------- Manzil -------------------------------- */

export type ManzilCardInput = Pick<LunarMansion, 'number' | 'nameArabic' | 'nameTransliteration' | 'spiritualFocus' | 'emoji'>;

export function mapManzilCard(mansion: ManzilCardInput, ctx: CardContext): ShareCardData {
  const arabicScript = isRtlLang(ctx.lang);
  return {
    ...base('manazil', ctx, ctx.strings.tools.manazil),
    headline: arabicScript ? mansion.nameArabic : mansion.nameTransliteration,
    arabic: arabicScript ? undefined : mansion.nameArabic,
    subline: fill(ctx.strings.mansionOf28, { n: mansion.number }),
    reflection: localized(ctx, mansion.spiritualFocus),
    symbol: mansion.emoji || '🌙',
  };
}
