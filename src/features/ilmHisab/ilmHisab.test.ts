import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { NextRequest } from 'next/server';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { middleware } from '../../../middleware';
import sitemap from '../../../app/sitemap';
import {
  AR_MIRROR_EXTRA,
  FR_NOINDEX_PATHS,
  INDEXABLE_UR_PATHS,
  LOCALIZED_PATHS,
  UR_PATHS,
  hreflangLanguages,
} from '@/src/lib/i18nRoutes';
import { rawTranslations } from '@/src/lib/translations';
import { TOOLS, sanitizeEventParams } from '@/src/lib/analytics';
import { ABJAD_MAGHRIBI, ABJAD_MASHRIQI } from '@/src/lib/abjad-maps';
import { greatestName } from './calculators';
import { HISAB_STRINGS } from './i18n';

vi.mock('@/src/features/calculator/components/InfoDisclosure', () => ({ InfoDisclosure: () => null }));
const { TraceSteps } = await import('./CalculationTrace');

const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), 'utf8');
const PATHS = [
  '/plus/ilm-al-hisab',
  '/plus/ilm-al-hisab/greatest-name',
  '/plus/ilm-al-hisab/surah-for-need',
  '/plus/ilm-al-hisab/ghalib-wal-maghlub',
];

describe('routing: four languages, all noindex, not in the sitemap', () => {
  it('registers the paths like /plus', () => {
    for (const p of PATHS) {
      expect(LOCALIZED_PATHS).not.toContain(p);
      expect(FR_NOINDEX_PATHS).toContain(p);
      expect(AR_MIRROR_EXTRA).toContain(p);
      expect(UR_PATHS[p]).toBe(`/ur${p}`);
      expect(INDEXABLE_UR_PATHS).not.toContain(p);
      expect(Object.keys(hreflangLanguages(p))).not.toContain('ur');
    }
    expect(JSON.stringify(sitemap())).not.toMatch(/ilm-al-hisab/);
  });

  it('middleware: /fr rewrites with noindex; /ar and /ur are noindex', async () => {
    for (const p of PATHS) {
      for (const prefix of ['/fr', '/ar', '/ur']) {
        const res = await middleware(new NextRequest(`https://www.asrar.app${prefix}${p}`));
        expect(res.headers.get('x-robots-tag'), `${prefix}${p}`).toMatch(/noindex/);
      }
      const fr = await middleware(new NextRequest(`https://www.asrar.app/fr${p}`));
      expect(fr.headers.get('x-middleware-rewrite')).toBe(`https://www.asrar.app${p}`);
    }
  });

  it('every page file exists; EN inherits the /plus noindex layout; AR/UR set noindex metadata', () => {
    expect(read('app/(site)/plus/layout.tsx')).toMatch(/robots:\s*\{\s*index:\s*false/);
    for (const p of PATHS) {
      expect(read(`app/(site)${p}/page.tsx`)).toContain('@/src/features/ilmHisab/IlmHisabPages');
      expect(read(`app/(ar)/ar${p}/page.tsx`)).toMatch(/robots:\s*\{\s*index:\s*false/);
      expect(read(`app/(ur)/ur${p}/page.tsx`)).toMatch(new RegExp(`urduMetadata\\('${p}'\\)`));
    }
  });
});

describe('i18n', () => {
  const langs = ['en', 'fr', 'ar', 'ur'] as const;
  const flatten = (o: unknown, pre = ''): Record<string, string> =>
    Object.entries(o as Record<string, unknown>).reduce<Record<string, string>>((acc, [k, v]) => {
      if (typeof v === 'string') acc[pre + k] = v;
      else Object.assign(acc, flatten(v, `${pre}${k}.`));
      return acc;
    }, {});

  it('every key exists in EN/FR/AR/UR; AR/UR Latin subtitles may be empty', () => {
    const en = Object.keys(flatten(HISAB_STRINGS.en)).sort();
    const optionalEmpty = new Set(['greatest.subtitle', 'ghalib.subtitle']);
    for (const l of langs) {
      const f = flatten(HISAB_STRINGS[l]);
      expect(Object.keys(f).sort(), l).toEqual(en);
      for (const [k, v] of Object.entries(f)) {
        if ((l === 'ar' || l === 'ur') && optionalEmpty.has(k)) {
          expect(v, `${l}.${k}`).toBe('');
          continue;
        }
        expect(v.trim(), `${l}.${k}`).not.toBe('');
      }
    }
    for (const l of langs) {
      const p = (rawTranslations[l] as { plus: Record<string, string> }).plus;
      for (const k of ['featureHisab', 'hisabFree', 'hisabPlus', 'hisabOpen']) expect(p[k], `${l}.plus.${k}`).toBeTruthy();
    }
  });

  it('the /plus intro says existing calculators stay free and Plus adds the study toolkit', () => {
    expect(rawTranslations.en.plus.intro).toMatch(/existing calculator stays free/);
    expect(rawTranslations.en.plus.intro).toMatch(/ʿIlm al-Ḥisāb study toolkit/);
    expect(rawTranslations.en.plus.intro).not.toMatch(/does not change any result/);
    expect(rawTranslations.en.plus.featureHisab).toBe('Classical ʿIlm al-Ḥisāb study toolkit');
    expect((rawTranslations.fr as { plus: Record<string, string> }).plus.featureHisab).toMatch(/étude classiques de ʿIlm al-Ḥisāb/);
    expect((rawTranslations.ar as { plus: Record<string, string> }).plus.featureHisab).toBe('أدوات دراسة علم الحساب الكلاسيكية');
    expect((rawTranslations.ur as { plus: Record<string, string> }).plus.featureHisab).toBe('کلاسیکی علمِ حساب کے مطالعے کے اوزار');
  });

  it('the disclaimer is the approved wording', () => {
    expect(HISAB_STRINGS.en.disclaimer).toBe(
      'Classical numerical tradition for historical study and reflection only — not prediction or a religious ruling. Only Allah knows the unseen.'
    );
    expect(HISAB_STRINGS.fr.disclaimer).toBe(
      'Tradition numérique classique, pour l’étude historique et la réflexion uniquement — ni prédiction ni avis religieux. Seul Allah connaît l’invisible.'
    );
    expect(HISAB_STRINGS.ar.disclaimer).toBe(
      'موروث عددي تقليدي للدراسة والتأمّل فقط — ليس تنبّؤًا ولا حكمًا شرعيًا، ولا يعلم الغيب إلا الله.'
    );
    expect(HISAB_STRINGS.ur.disclaimer).toBe(
      'روایتی عددی طریقہ، صرف مطالعے اور غور و فکر کے لیے — یہ پیش گوئی یا شرعی حکم نہیں، غیب کا علم صرف اللہ کو ہے۔'
    );
  });

  it('Language Reviewer and Islamic Scholar wording is in place', () => {
    expect(HISAB_STRINGS.ar.surah.ayat).toBe('عدد الآيات: {n}');
    expect(HISAB_STRINGS.ur.sampleNote).toBe('نمونے کے ناموں محمد اور فاطمہ کے ساتھ جھلک۔');
    expect(HISAB_STRINGS.ur.totalBeforeReduction).toBe('تخفیف سے پہلے کا مجموعہ');
    expect(HISAB_STRINGS.ar.totalBeforeReduction).toBe('المجموع قبل الردّ');
    expect(HISAB_STRINGS.ur.surah.subtitle).toBe('قضائے حاجت');
    expect(HISAB_STRINGS.en.greatest.title).toBe('Traditional "Ismullāhil Aʿẓam" Calculation (Abjad)');
    expect(HISAB_STRINGS.en.surah.title).toBe('Qur’an Sūrah Pairing (Traditional Abjad)');
    expect(HISAB_STRINGS.en.ghalib.sideGhalib).toBe(
      'Ghālib — classical table term (historical study only, not a prediction)'
    );
    expect(HISAB_STRINGS.en.ghalib.sideMaghlub).toBe(
      'Maghlūb — classical table term (historical study only, not a prediction)'
    );
    const visible = langs.flatMap((l) => Object.values(flatten(HISAB_STRINGS[l]))).join('\n');
    expect(visible).not.toMatch(/favourable|unfavourable|favorable|défavorable|محمودة|غير محمودة|روایت میں موافق|روایت میں ناموافق/);
    expect(visible).not.toMatch(/for a decision|pour une décision|في قرار|کسی فیصلے کے لیے/);
    expect(HISAB_STRINGS.ar.greatest.subtitle).toBe('');
    expect(HISAB_STRINGS.ur.ghalib.subtitle).toBe('');
    expect(`${HISAB_STRINGS.ar.greatest.subtitle}${HISAB_STRINGS.ar.ghalib.subtitle}${HISAB_STRINGS.ur.greatest.subtitle}${HISAB_STRINGS.ur.ghalib.subtitle}`).not.toMatch(
      /Ismullāhil|Ghālib wal-Maghlūb/
    );
  });

  it('no عنصري in Arabic; no Life/Death verdict wording anywhere a user can see', () => {
    const all = langs.flatMap((l) => Object.values(flatten(HISAB_STRINGS[l])));
    expect(Object.values(flatten(HISAB_STRINGS.ar)).join(' ')).not.toMatch(/عنصري|عنصرية|عناصري/);
    const src = ['i18n.ts', 'IlmHisabPages.tsx', 'CalculationTrace.tsx', 'SurahText.tsx', 'calculators.ts']
      .map((f) => read(`src/features/ilmHisab/${f}`))
      .join('\n');
    const banned = /\b(life|death|alive|dead|dies|vie|mort|vivant)\b|الحياة|الموت|حي\b|ميت|زندگی|موت|زندہ|مردہ/i;
    for (const v of all) expect(v, v).not.toMatch(banned);
    expect(src).not.toMatch(/\b(Life|Death)\b/);
  });
});

describe('analytics', () => {
  it('new tool ids are allow-listed; nothing but tool and lang is sent', () => {
    for (const t of ['greatest_name', 'surah_for_need', 'ghalib_wal_maghlub']) expect(TOOLS).toContain(t);
    expect(
      sanitizeEventParams('calculation_complete', {
        tool: 'greatest_name',
        lang: 'ar',
        name: 'محمد',
        mother: 'فاطمة',
        result: 60,
      } as never)
    ).toEqual({ tool: 'greatest_name', lang: 'ar' });
  });

  it('pages send only calculation_complete {tool, lang}, keep inputs masked and out of URLs', () => {
    const src = read('src/features/ilmHisab/IlmHisabPages.tsx');
    const calls = [...src.matchAll(/trackEvent\(([^)]*)\)/g)].map((m) => m[1]);
    expect(calls).toHaveLength(3);
    for (const c of calls) expect(c).toMatch(/^'calculation_complete', \{ tool: '[a-z_]+', lang: lang as Lang \}$/);
    expect(src).not.toMatch(/searchParams|router\.push|\?name=/);
    expect(src).toContain('data-clarity-mask="true"');
  });
});

describe('breakdown', () => {
  const labels = { maghribi: 'Maghribi', mashriqi: 'Mashriqi' };
  it('names the active Abjad system and changes with it', () => {
    const mash = renderToStaticMarkup(createElement(TraceSteps, { trace: greatestName('علي', 'حواء', ABJAD_MASHRIQI).trace, lang: 'en', systemLabels: labels }));
    const magh = renderToStaticMarkup(createElement(TraceSteps, { trace: greatestName('علي', 'حواء', ABJAD_MAGHRIBI).trace, lang: 'en', systemLabels: labels }));
    expect(mash).toContain('Calculated with Mashriqi Abjad');
    expect(magh).toContain('Calculated with Maghribi Abjad');
    expect(mash).toContain('8,140');
    expect(magh).toContain('6,490');
    expect(mash).toContain('110 + 15 + 328');
    expect(mash).toContain('453 reduced to 1–99 → 57');
  });

  it('is localized (Arabic system line)', () => {
    const ar = renderToStaticMarkup(createElement(TraceSteps, { trace: greatestName('محمد', 'فاطمة', ABJAD_MASHRIQI).trace, lang: 'ar', systemLabels: labels }));
    expect(ar).toContain('حُسِب بحسب الأبجد المشرقي');
  });
});
