import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), 'utf8');

describe('Get the app banner localisation and placement', () => {
  it('uses uiLanguage (not the en/fr-only content language) and has copy in all four languages', () => {
    const src = read('src/components/GetTheAppBanner.tsx');
    expect(src).toContain("const { uiLanguage } = useLanguage()");
    expect(src).not.toMatch(/language === 'fr'/);
    for (const needle of [
      "en: {",
      "fr: {",
      "ar: {",
      "ur: {",
      'حمّل تطبيق أسراريّة',
      'اسراریہ ایپ حاصل کریں',
      'حسابِ جمل · نام اور والدہ کے نام سے برج · ساعاتِ کواکب · ذکر',
      "dir={isRtl ? 'rtl' : 'ltr'}",
      'data-install-lang={lang}',
      'data-install-page={resolvedPage}',
      "playStoreUrl(lang, resolvedPage)",
      "imageAlt('googlePlayBadge', 'Get it on Google Play', uiLanguage)",
    ]) {
      expect(src, needle).toContain(needle);
    }
    // Reflection / no-prediction framing: no guaranteed-protection wording.
    expect(src).not.toMatch(/عنصري|عنصرية|عناصري/);
  });

  it('keeps the homepage banner and adds an in-flow card after the four busy calculators', () => {
    expect(read('asrar-everyday-app.tsx')).toContain('<GetTheAppBanner');
    expect(read('src/components/layout/RootShell.tsx')).toContain('<SiteAppBanner />');
    expect(read('src/components/SiteAppBanner.tsx')).toContain('isHomePath');
    const placements: [string, string][] = [
      ['app/(site)/name-and-mother-burj/BurjCalculator.tsx', 'burj'],
      ['app/(site)/compatibility/CompatibilityCalculator.tsx', 'compatibility'],
      ['app/(site)/abjad/AbjadCalculator.tsx', 'abjad'],
      ['app/(site)/planetary-hours/PlanetaryHoursPage.tsx', 'planetary_hours'],
    ];
    for (const [file, page] of placements) {
      const src = read(file);
      expect(src, file).toContain('GetTheAppBanner');
      expect(src, file).toContain('variant="inline"');
      expect(src, file).toContain(`page="${page}"`);
    }
  });

  it('records only allow-listed lang and page on a Play click, never the href', () => {
    const src = read('src/components/analytics/AnalyticsClickTracker.tsx');
    expect(src).toContain("trackEvent('install_app_click', { store: 'google_play', lang, page })");
    expect(src).not.toMatch(/trackEvent\('install_app_click'[^;]*href/);
  });
});
