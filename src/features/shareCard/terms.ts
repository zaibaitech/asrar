/**
 * Names used on share cards, per language.
 *
 * Arabic and Urdu values are copied verbatim from the reviewed UI catalogs
 * (public/i18n/ar-ui.json and public/i18n/ur-ui.json, the same strings the
 * tool pages show), so the card adds no new Arabic/Urdu wording here.
 * French values match src/lib/i18n/fr.ts.
 */
import type { ShareCardLang } from './types';

type L4 = Record<ShareCardLang, string>;

export const ZODIAC: readonly L4[] = [
  { en: 'Aries', fr: 'Bélier', ar: 'الحمل', ur: 'حمل' },
  { en: 'Taurus', fr: 'Taureau', ar: 'الثور', ur: 'ثور' },
  { en: 'Gemini', fr: 'Gémeaux', ar: 'الجوزاء', ur: 'جوزا' },
  { en: 'Cancer', fr: 'Cancer', ar: 'السرطان', ur: 'سرطان' },
  { en: 'Leo', fr: 'Lion', ar: 'الأسد', ur: 'اسد' },
  { en: 'Virgo', fr: 'Vierge', ar: 'العذراء', ur: 'سنبلہ' },
  { en: 'Libra', fr: 'Balance', ar: 'الميزان', ur: 'میزان' },
  { en: 'Scorpio', fr: 'Scorpion', ar: 'العقرب', ur: 'عقرب' },
  { en: 'Sagittarius', fr: 'Sagittaire', ar: 'القوس', ur: 'قوس' },
  { en: 'Capricorn', fr: 'Capricorne', ar: 'الجدي', ur: 'جدی' },
  { en: 'Aquarius', fr: 'Verseau', ar: 'الدلو', ur: 'دلو' },
  { en: 'Pisces', fr: 'Poissons', ar: 'الحوت', ur: 'حوت' },
];
export const ZODIAC_GLYPHS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'] as const;

/** Index 0-11 from a sign key such as 'aries' or 'Aries'; -1 if unknown. */
export function zodiacIndex(sign: string | undefined | null): number {
  if (!sign) return -1;
  const s = sign.trim().toLowerCase();
  return ZODIAC.findIndex((z) => z.en.toLowerCase() === s);
}

export const ELEMENTS: Readonly<Record<'fire' | 'water' | 'air' | 'earth', L4>> = {
  fire: { en: 'Fire', fr: 'Feu', ar: 'النار', ur: 'آگ' },
  water: { en: 'Water', fr: 'Eau', ar: 'الماء', ur: 'پانی' },
  air: { en: 'Air', fr: 'Air', ar: 'الهواء', ur: 'ہوا' },
  earth: { en: 'Earth', fr: 'Terre', ar: 'التراب', ur: 'مٹی' },
};
export const ELEMENT_EMOJI: Readonly<Record<keyof typeof ELEMENTS, string>> = { fire: '🔥', water: '💧', air: '🌬️', earth: '🌍' };

export const PLANETS: Readonly<Record<string, L4>> = {
  Sun: { en: 'Sun', fr: 'Soleil', ar: 'الشمس', ur: 'شمس' },
  Moon: { en: 'Moon', fr: 'Lune', ar: 'القمر', ur: 'قمر' },
  Mars: { en: 'Mars', fr: 'Mars', ar: 'المريخ', ur: 'مریخ' },
  Mercury: { en: 'Mercury', fr: 'Mercure', ar: 'عطارد', ur: 'عطارد' },
  Jupiter: { en: 'Jupiter', fr: 'Jupiter', ar: 'المشتري', ur: 'مشتری' },
  Venus: { en: 'Venus', fr: 'Vénus', ar: 'الزهرة', ur: 'زہرہ' },
  Saturn: { en: 'Saturn', fr: 'Saturne', ar: 'زحل', ur: 'زحل' },
};
export const PLANET_GLYPHS: Readonly<Record<string, string>> = {
  Sun: '☉', Moon: '☽', Mars: '♂', Mercury: '☿', Jupiter: '♃', Venus: '♀', Saturn: '♄',
};

export const DAYS: Readonly<Record<string, L4>> = {
  Sunday: { en: 'Sunday', fr: 'Dimanche', ar: 'الأحد', ur: 'اتوار' },
  Monday: { en: 'Monday', fr: 'Lundi', ar: 'الاثنين', ur: 'پیر' },
  Tuesday: { en: 'Tuesday', fr: 'Mardi', ar: 'الثلاثاء', ur: 'منگل' },
  Wednesday: { en: 'Wednesday', fr: 'Mercredi', ar: 'الأربعاء', ur: 'بدھ' },
  Thursday: { en: 'Thursday', fr: 'Jeudi', ar: 'الخميس', ur: 'جمعرات' },
  Friday: { en: 'Friday', fr: 'Vendredi', ar: 'الجمعة', ur: 'جمعہ' },
  Saturday: { en: 'Saturday', fr: 'Samedi', ar: 'السبت', ur: 'ہفتہ' },
};

/** Tool accent colours, same as the Open Graph cards (src/lib/og/card.tsx ACCENTS). */
export const TOOL_ACCENT = {
  burj: '#A78BFA', // violet
  compatibility: '#F472B6', // pink
  planet_of_the_day: '#FBBF24', // amber
  manazil: '#818CF8', // indigo
} as const;
