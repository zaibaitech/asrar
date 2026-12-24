/**
 * Sprint 2: Name Comparison Dossier (PDF), Plus routing and the Plus
 * share-card watermark.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { middleware } from '../../../middleware';
import { rawTranslations } from '../../lib/translations';
import { entitlementsFor, isActivePlus, FREE_ENTITLEMENTS } from '../../lib/entitlements';
import {
  AR_MIRROR_EXTRA,
  FR_NOINDEX_PATHS,
  INDEXABLE_UR_PATHS,
  LOCALIZED_PATHS,
  UR_PATHS,
  equivalentLocalePath,
  hreflangLanguages,
  localizeHref,
} from '../../lib/i18nRoutes';
import sitemap from '../../../app/sitemap';
import { mapCompatibilityCard, type CardContext } from '../shareCard/mappers';
import { SAMPLE_INPUT, computeDossier, dominantElements } from './compute';
import { allPaidStrings, getPaidContent } from './paidContent';
import { buildPdf } from './pdf';

const root = path.resolve(__dirname, '../../..');
const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8');
const LANGS = ['en', 'fr', 'ar', 'ur'] as const;

function files(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) {
      if (f !== 'node_modules' && !f.startsWith('.')) files(p, out);
    } else if (/\.(ts|tsx)$/.test(f) && !/\.test\.tsx?$/.test(f)) out.push(p);
  }
  return out;
}

/** Every public dossier string plus every paid one, all languages. */
function dossierTexts(): string[] {
  const out: string[] = [...allPaidStrings()];
  const walk = (v: unknown) => {
    if (typeof v === 'string') out.push(v);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  for (const l of LANGS) {
    walk((rawTranslations[l] as { dossier?: unknown }).dossier);
    walk((rawTranslations[l] as { plus?: unknown }).plus);
  }
  return out;
}

describe('dossier content rules (reflection, not prediction)', () => {
  const all = dossierTexts().join('\n');

  it('covers all four languages', () => {
    for (const l of LANGS) {
      expect((rawTranslations[l] as { dossier?: { disclaimer?: string } }).dossier?.disclaimer, l).toBeTruthy();
      expect(getPaidContent(l, 5).prompts).toHaveLength(6);
    }
  });

  it('has the disclaimer in all four languages, on the cover and in every page footer', () => {
    expect(rawTranslations.en.dossier.disclaimer).toBe('For reflection, not prediction — no number decides a marriage.');
    expect(rawTranslations.fr.dossier?.disclaimer).toMatch(/réflexion.*prédiction.*mariage/);
    expect(rawTranslations.ar.dossier?.disclaimer).toMatch(/للتأمّل.*للتنبّؤ.*الزواج/);
    expect(rawTranslations.ur.dossier?.disclaimer).toMatch(/غور و فکر.*پیش گوئی.*شادی/);
    const render = read('src/features/dossier/render.ts');
    // drawFrame (every page) and the cover box both draw it.
    expect(render.match(/m\.s\.disclaimer/g)?.length).toBeGreaterThanOrEqual(2);
    expect(render).toMatch(/function drawFrame[\s\S]*?m\.s\.disclaimer/);
    expect(render).toMatch(/function pageCover[\s\S]*?m\.s\.disclaimer/);
  });

  it('never uses عنصري / عنصرية / عناصري', () => {
    expect(all).not.toMatch(/عنصري|عنصرية|عناصري/);
    expect(read('src/features/dossier/render.ts')).not.toMatch(/عنصري|عنصرية|عناصري/);
  });

  it('has no sun-sign labels (no Western zodiac comparison in anything paid)', () => {
    const latin = /\b(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces|zodiac|sun sign|horoscope|Bélier|Taureau|Gémeaux|Lion|Vierge|Balance|Scorpion|Sagittaire|Capricorne|Verseau|Poissons|zodiaque)\b|[♈-♓]/;
    expect(all).not.toMatch(latin);
    // Arabic-script sign names as whole words (ابجدی contains جدی, حملها contains حمل).
    const signs = new Set(['الحمل', 'الثور', 'الجوزاء', 'السرطان', 'الأسد', 'العذراء', 'الميزان', 'العقرب', 'القوس', 'الجدي', 'الدلو', 'الحوت', 'برج', 'الأبراج', 'حمل', 'ثور', 'جوزا', 'سرطان', 'اسد', 'سنبلہ', 'میزان', 'عقرب', 'قوس', 'جدی', 'دلو', 'حوت', 'بروج']);
    const words = all.split(/[^\u0600-\u06FF]+/).map((w) => w.replace(/[\u064B-\u0652]/g, ''));
    expect(words.filter((w) => signs.has(w))).toEqual([]);
    for (const f of ['compute.ts', 'render.ts', 'paidContent.ts', 'DossierOffer.tsx']) {
      expect(read(`src/features/dossier/${f}`), f).not.toMatch(/sunSign|ZODIAC|AstrologicalCompatibility|zodiacIndex/);
    }
  });

  it('has no marriage verdicts, outcome scores or talisman / ruqyah claims', () => {
    const verdicts =
      /favou?rable for marriage|difficulty in marriage|(good|bad|perfect|ideal|best|worst) match|(not )?compatible|incompatible|you (will|should|must) (marry|not marry)|guarantee|destined|\d+\s?%\s?(match|compatib)|score|talisman|amulet|awf[āa]q|wafq|ruqy|تعويذ|طلسم|وفق|رقية|تعویذ|نقش|favorable au mariage|compatibles?\b/i;
    expect(all).not.toMatch(verdicts);
  });

  it('does not reuse the marriage-context or severity archetype texts', () => {
    const code = (f: string) => read(`src/features/dossier/${f}`).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const src = code('paidContent.ts') + code('compute.ts') + code('render.ts');
    expect(src).not.toMatch(/SOUL_CONNECTION_ARCHETYPES\[|\.marriage\b|severity/);
  });
});

describe('the PDF is offered on the Name Comparison result only', () => {
  const panel = read('src/features/compatibility/CompatibilityPanel.tsx');

  it('the soul-connection (names) result offers the dossier', () => {
    expect(panel).toMatch(/build=\{\(ctx, opts\) => mapCompatibilityCard\(soulConnectionResult, ctx, opts\)\}\s*dossier=\{\{/);
    expect(panel).toMatch(/\{dossier && <DossierOffer input=\{dossier\} \/>\}/);
  });

  it('no birth-date (astrological) result offers it', () => {
    const astro = panel.slice(panel.indexOf(') : astrologicalResult ? ('), panel.indexOf(') : divineNameResult ? ('));
    expect(astro).toMatch(/<ResultShareActions/);
    expect(astro).not.toMatch(/dossier=|DossierOffer/);
    expect(panel.match(/<DossierOffer/g)).toHaveLength(1);
  });
});

describe('paid text stays on the server', () => {
  it('only the content route (and type-only imports) use paidContent.ts', () => {
    const users = [...files(path.join(root, 'src')), ...files(path.join(root, 'app'))]
      .map((f) => [path.relative(root, f), readFileSync(f, 'utf8')] as const)
      .filter(([, src]) => /from ['"][^'"]*dossier\/paidContent['"]/.test(src) || /from ['"]\.\/paidContent['"]/.test(src));
    const valueImports = users.filter(([, src]) => /import\s+(?!type\b)[^;]*from ['"][^'"]*paidContent['"]/.test(src)).map(([f]) => f);
    expect(valueImports.sort()).toEqual(['src/lib/billing/pdfAccess.ts']);
    // And pdfAccess is only reached from API routes.
    const pdfAccessUsers = [...files(path.join(root, 'src')), ...files(path.join(root, 'app'))]
      .filter((f) => /billing\/pdfAccess['"]/.test(readFileSync(f, 'utf8')))
      .map((f) => path.relative(root, f));
    expect(pdfAccessUsers.every((f) => f.startsWith('app/api/'))).toBe(true);
  });
});

describe('dossier computation', () => {
  it('letter-by-letter values, kabīr totals and the comparison number (sample: أحمد · مريم, Maghribi)', () => {
    const d = computeDossier(SAMPLE_INPUT);
    expect(d.person1.letters.map((l) => [l.letter, l.value, l.element])).toEqual([
      ['أ', 1, 'fire'],
      ['ح', 8, 'earth'],
      ['م', 40, 'fire'],
      ['د', 4, 'earth'],
    ]);
    expect(d.person1.kabir).toBe(53);
    expect(d.person2.kabir).toBe(290);
    expect(d.sum).toBe(350);
    expect(d.number).toBe(8); // 350 mod 9
    expect(dominantElements(d.person1.elements)).toEqual(['fire', 'earth']);
  });

  it('uses the selected Abjad order for values, the same 28-letter table for elements', () => {
    const input = { person1: { name: 'Salma', arabicName: 'سلمى' }, person2: { name: 'Shams', arabicName: 'شمس' }, system: 'Maghribi' as const };
    const mag = computeDossier(input);
    const mash = computeDossier({ ...input, system: 'Mashriqi' });
    expect(mag.person1.letters[0].value).toBe(300);
    expect(mash.person1.letters[0].value).toBe(60);
    expect(mag.person2.letters[0].value).toBe(1000);
    expect(mash.person2.letters[0].value).toBe(300);
    expect(mag.person1.elements).toEqual(mash.person1.elements);
    // alif maqṣūra counts as yāʾ (10, Air)
    expect(mag.person1.letters[3]).toEqual({ letter: 'ى', value: 10, element: 'air' });
  });
});

describe('PDF writer', () => {
  it('writes a valid PDF skeleton: one page per image, correct xref offsets, no names in metadata', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const bytes = buildPdf([
      { jpeg, width: 1240, height: 1754 },
      { jpeg, width: 1240, height: 1754 },
    ]);
    const text = new TextDecoder('latin1').decode(bytes);
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(text).toMatch(/\/Type \/Pages \/Count 2/);
    expect(text.match(/\/Subtype \/Image/g)).toHaveLength(2);
    expect(text).toMatch(/\/Title \(Asrar - Classical Abjad Name Comparison and Reflection Dossier\)/);
    const startxref = Number(text.match(/startxref\n(\d+)/)![1]);
    expect(text.slice(startxref, startxref + 4)).toBe('xref');
    const offsets = [...text.slice(startxref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    expect(offsets).toHaveLength(9);
    offsets.forEach((o, i) => expect(text.slice(o, o + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`));
  });
});

describe('Plus: watermark-free share cards', () => {
  it('Plus gives showWatermark: false, free keeps it', () => {
    expect(entitlementsFor(true).showWatermark).toBe(false);
    expect(FREE_ENTITLEMENTS.showWatermark).toBe(true);
    expect(entitlementsFor(isActivePlus({ plan: 'plus', plus_expires_at: null })).showWatermark).toBe(false);
    expect(entitlementsFor(isActivePlus({ plan: 'plus', plus_expires_at: '2000-01-01T00:00:00Z' })).showWatermark).toBe(true);
  });

  it('the card built for a Plus member carries showWatermark: false', () => {
    const result = { person1: { name: 'Aḥmad', arabicName: 'أحمد', kabir: 53 }, person2: { name: 'Maryam', arabicName: 'مريم', kabir: 290 }, soulNumber: 8 };
    const ctx = (showWatermark: boolean): CardContext => ({ lang: 'en', strings: rawTranslations.en.shareCard, showWatermark, source: 'whatsapp' });
    expect(mapCompatibilityCard(result as never, ctx(entitlementsFor(true).showWatermark)).showWatermark).toBe(false);
    expect(mapCompatibilityCard(result as never, ctx(FREE_ENTITLEMENTS.showWatermark)).showWatermark).toBe(true);
    // ShareCardActions passes useEntitlements().showWatermark into the card context.
    expect(read('src/features/shareCard/ShareCardActions.tsx')).toMatch(/const \{ showWatermark \} = useEntitlements\(\);[\s\S]*showWatermark, source: 'whatsapp'/);
  });
});

describe('/plus pages: four languages, all noindex', () => {
  const paths = ['/plus', '/plus/success', '/plus/cancel', '/plus/dossier'];

  it('are not SEO pages: not localized, not indexable Urdu, not in the sitemap or hreflang', () => {
    for (const p of paths) {
      expect(LOCALIZED_PATHS).not.toContain(p);
      expect(FR_NOINDEX_PATHS).toContain(p);
      expect(AR_MIRROR_EXTRA).toContain(p);
      expect(UR_PATHS[p]).toBe(`/ur${p}`);
      expect(INDEXABLE_UR_PATHS).not.toContain(p);
      expect(Object.keys(hreflangLanguages(p))).not.toContain('ar');
      expect(Object.keys(hreflangLanguages(p))).not.toContain('ur');
    }
    expect(JSON.stringify(sitemap())).not.toMatch(/\/plus/);
  });

  it('the locale switcher and links find each language version', () => {
    expect(equivalentLocalePath('/plus', 'fr')).toBe('/fr/plus');
    expect(equivalentLocalePath('/fr/plus/dossier', 'ar')).toBe('/ar/plus/dossier');
    expect(equivalentLocalePath('/ar/plus', 'ur')).toBe('/ur/plus');
    expect(equivalentLocalePath('/ur/plus/cancel', 'en')).toBe('/plus/cancel');
    expect(localizeHref('/plus?x=1', 'fr')).toBe('/fr/plus?x=1');
  });

  it('middleware: /fr is rewritten with noindex, /ar and /ur get noindex, the EN page relies on its metadata', async () => {
    for (const p of paths) {
      for (const prefix of ['/fr', '/ar', '/ur']) {
        const res = await middleware(new NextRequest(`https://www.asrar.app${prefix}${p}`));
        expect(res.headers.get('x-robots-tag'), `${prefix}${p}`).toMatch(/noindex/);
      }
      const fr = await middleware(new NextRequest(`https://www.asrar.app/fr${p}`));
      expect(fr.headers.get('x-middleware-rewrite'), p).toBe(`https://www.asrar.app${p}`);
    }
    // The French SEO pages stay indexable.
    expect((await middleware(new NextRequest('https://www.asrar.app/fr/abjad'))).headers.get('x-robots-tag')).toBeNull();
  });

  it('every page file sets noindex metadata', () => {
    expect(read('app/(site)/plus/layout.tsx')).toMatch(/robots:\s*\{\s*index:\s*false/);
    for (const p of paths) {
      expect(read(`app/(ar)/ar${p}/page.tsx`)).toMatch(/robots:\s*\{\s*index:\s*false/);
      expect(read(`app/(ur)/ur${p}/page.tsx`)).toMatch(new RegExp(`urduMetadata\\('${p}'\\)`));
    }
  });
});

describe('Islamic Scholar pass (Dec 2026)', () => {
  it('tāʾ marbūṭa counts as hāʾ (5, Fire) in the dossier, the shared table and the calculator', async () => {
    const d = computeDossier({ person1: { name: 'Fāṭima', arabicName: 'فاطمة' }, person2: { name: 'Maryam', arabicName: 'مريم' }, system: 'Maghribi' });
    expect(d.person1.letters.at(-1)).toMatchObject({ value: 5, element: 'fire' });
    const { LETTER_ELEMENTS } = await import('../../components/hadad-summary/hadad-core');
    expect(LETTER_ELEMENTS['ة']).toBe(LETTER_ELEMENTS['ه']);
    const { analyzeText } = await import('../calculator/lib/textAnalysis');
    expect(analyzeText('فاطمة')!.elemental.counts).toEqual({ fire: 5, water: 0, air: 0, earth: 0 });
    for (const l of LANGS) expect((rawTranslations[l] as { dossier: { conventionNote: string } }).dossier.conventionNote, l).toMatch(/\(ة\)/);
  });

  it('every letter-element table in the codebase maps ة to Fire (one rule on every screen)', () => {
    const entry = /['"]?ة['"]?\s*:\s*['"](fire|air|water|earth)['"]/gi;
    const found = [...files(path.join(root, 'src')), ...files(path.join(root, 'app'))].flatMap((f) =>
      [...readFileSync(f, 'utf8').matchAll(entry)].map((m) => [path.relative(root, f), m[1].toLowerCase()] as const),
    );
    expect(found.map(([f]) => f).sort()).toEqual([
      'src/components/hadad-summary/hadad-core.ts',
      'src/features/calculator/lib/textAnalysis.ts',
      'src/features/ilm-huruf/IlmHurufPanel.tsx',
      'src/features/ilm-huruf/core.ts',
      'src/utils/relationshipCompatibility.ts',
    ]);
    expect(found.filter(([, el]) => el !== 'fire')).toEqual([]);
  });

  it('shows the auto-renewal disclosure under the Plus Subscribe buttons, in all four languages', () => {
    for (const l of LANGS) expect((rawTranslations[l] as { plus: { autoRenewNote?: string } }).plus.autoRenewNote, l).toBeTruthy();
    expect(rawTranslations.en.plus.autoRenewNote).toMatch(/renews automatically .* until you cancel/);
    const views = read('src/features/billing/PlusViews.tsx');
    const buttons = views.indexOf('onClick={() => subscribe(k)}');
    const note = views.indexOf('{p.autoRenewNote}');
    expect(buttons).toBeGreaterThan(0);
    expect(note).toBeGreaterThan(buttons);
    expect(note - buttons).toBeLessThan(600);
  });

  it('names the product "Name Comparison Dossier (PDF)" in EN and FR', () => {
    expect(rawTranslations.en.plus.featurePdf).toBe('Name Comparison Dossier (PDF)');
    expect(rawTranslations.en.dossier.shortName).toBe('Name Comparison Dossier (PDF)');
    expect(rawTranslations.fr.plus?.featurePdf).toBe('Dossier de comparaison des noms (PDF)');
    expect(rawTranslations.fr.dossier?.shortName).toBe('Dossier de comparaison des noms (PDF)');
  });
});
