import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from '../../middleware';
import {
  LANGUAGE_COOKIE,
  detectFromAcceptLanguage,
  detectFromNavigatorLanguages,
  languageFromPathname,
  parseAcceptLanguage,
  readLanguageCookie,
  resolveClientLanguage,
  resolveRequestLanguage,
} from './detectLanguage';

describe('Accept-Language parsing', () => {
  it('maps Arabic, Urdu and French regional variants to the UI language', () => {
    expect(detectFromAcceptLanguage('ar-SA')).toBe('ar');
    expect(detectFromAcceptLanguage('ar-EG,ar;q=0.9')).toBe('ar');
    expect(detectFromAcceptLanguage('ar-MA,ar;q=0.8,en;q=0.5')).toBe('ar');
    expect(detectFromAcceptLanguage('ur-PK')).toBe('ur');
    expect(detectFromAcceptLanguage('ur-IN,ur;q=0.9,en;q=0.8')).toBe('ur');
    expect(detectFromAcceptLanguage('fr-SN,fr;q=0.9')).toBe('fr');
    expect(detectFromAcceptLanguage('fr-FR,fr;q=0.9,en;q=0.8')).toBe('fr');
  });

  it('honours q-weights and skips unsupported languages', () => {
    expect(detectFromAcceptLanguage('ar-SA,ar;q=0.9,en;q=0.8')).toBe('ar');
    expect(detectFromAcceptLanguage('ur-PK,ur;q=0.9,en;q=0.8')).toBe('ur');
    expect(detectFromAcceptLanguage('en-US,en;q=0.9,ar;q=0.8')).toBe('en');
    expect(detectFromAcceptLanguage('en;q=0.8,ar;q=0.9')).toBe('ar');
    expect(detectFromAcceptLanguage('de-DE,de;q=0.9,ur;q=0.8,en;q=0.7')).toBe('ur');
    expect(detectFromAcceptLanguage('zh-CN,zh;q=0.9,ja;q=0.8')).toBe('en');
    expect(detectFromAcceptLanguage('fr;q=0.4,ar;q=0.7,ur;q=0.6')).toBe('ar');
  });

  it('treats a missing, empty or wildcard header as English', () => {
    expect(detectFromAcceptLanguage(null)).toBe('en');
    expect(detectFromAcceptLanguage('')).toBe('en');
    expect(detectFromAcceptLanguage('*')).toBe('en');
    expect(detectFromAcceptLanguage('*,ar;q=0.1')).toBe('en');
  });

  it('ignores q=0 and keeps original order when q is equal', () => {
    expect(detectFromAcceptLanguage('ar;q=0,fr;q=0.8')).toBe('fr');
    expect(parseAcceptLanguage('ar,fr').map((e) => e.tag)).toEqual(['ar', 'fr']);
    expect(detectFromAcceptLanguage('ar,fr')).toBe('ar');
  });
});

describe('navigator.languages parsing', () => {
  it('uses the first supported language in priority order', () => {
    expect(detectFromNavigatorLanguages(['ar-SA', 'ar', 'en'])).toBe('ar');
    expect(detectFromNavigatorLanguages(['ar-EG'])).toBe('ar');
    expect(detectFromNavigatorLanguages(['ar-MA', 'fr-FR'])).toBe('ar');
    expect(detectFromNavigatorLanguages(['ur-PK', 'ur', 'en-US'])).toBe('ur');
    expect(detectFromNavigatorLanguages(['ur-IN'])).toBe('ur');
    expect(detectFromNavigatorLanguages(['fr-SN', 'fr', 'en'])).toBe('fr');
    expect(detectFromNavigatorLanguages(['fr-FR'])).toBe('fr');
    expect(detectFromNavigatorLanguages(['de-DE', 'ur-PK', 'en'])).toBe('ur');
    expect(detectFromNavigatorLanguages(['zh-CN', 'ja'])).toBe('en');
  });

  it('falls back to navigator.language when the list is empty', () => {
    expect(detectFromNavigatorLanguages([], 'ar-SA')).toBe('ar');
    expect(detectFromNavigatorLanguages(null, 'ur-PK')).toBe('ur');
    expect(detectFromNavigatorLanguages(undefined, 'fr-SN')).toBe('fr');
    expect(detectFromNavigatorLanguages([], 'en-GB')).toBe('en');
  });
});

describe('saved preference and explicit URL precedence', () => {
  it('lets ?lang= win over cookie and Accept-Language', () => {
    expect(
      resolveRequestLanguage({
        urlLang: 'ur',
        cookieLang: 'fr',
        acceptLanguage: 'ar-SA,ar;q=0.9',
      }),
    ).toBe('ur');
    expect(
      resolveRequestLanguage({
        urlLang: 'ar',
        cookieLang: 'en',
        acceptLanguage: 'fr-FR',
      }),
    ).toBe('ar');
  });

  it('lets a saved cookie win over Accept-Language', () => {
    expect(
      resolveRequestLanguage({
        cookieLang: 'en',
        acceptLanguage: 'ar-SA,ar;q=0.9,en;q=0.8',
      }),
    ).toBe('en');
    expect(
      resolveRequestLanguage({
        cookieLang: 'ur',
        acceptLanguage: 'fr-SN,fr;q=0.9',
      }),
    ).toBe('ur');
    expect(
      resolveRequestLanguage({
        cookieLang: 'fr',
        acceptLanguage: 'ur-PK',
      }),
    ).toBe('fr');
  });

  it('detects from Accept-Language only when there is no URL lang or cookie', () => {
    expect(resolveRequestLanguage({ acceptLanguage: 'ar-SA,ar;q=0.9,en;q=0.8' })).toBe('ar');
    expect(resolveRequestLanguage({ acceptLanguage: 'ur-PK,ur;q=0.9,en;q=0.8' })).toBe('ur');
    expect(resolveRequestLanguage({ acceptLanguage: 'fr-SN,fr;q=0.9' })).toBe('fr');
    expect(resolveRequestLanguage({ cookieLang: 'nope', acceptLanguage: 'de' })).toBe('en');
  });

  it('never lets detection override a locale-prefixed URL', () => {
    expect(languageFromPathname('/fr')).toBe('fr');
    expect(languageFromPathname('/fr/abjad')).toBe('fr');
    expect(languageFromPathname('/ar')).toBe('ar');
    expect(languageFromPathname('/ar/abjad')).toBe('ar');
    expect(languageFromPathname('/ur')).toBe('ur');
    expect(languageFromPathname('/ur/abjad')).toBe('ur');
    expect(languageFromPathname('/')).toBeNull();
    expect(languageFromPathname('/abjad')).toBeNull();

    expect(
      resolveClientLanguage({
        pathname: '/fr/abjad',
        saved: 'ar',
        cookieLang: 'ur',
        navigatorLanguages: ['ur-PK'],
      }),
    ).toBe('fr');
    expect(
      resolveClientLanguage({
        pathname: '/ar',
        search: '?lang=en',
        saved: 'fr',
        navigatorLanguages: ['en-US'],
      }),
    ).toBe('ar');
    expect(
      resolveClientLanguage({
        pathname: '/ur/abjad',
        saved: 'en',
        navigatorLanguages: ['fr-FR'],
      }),
    ).toBe('ur');
  });

  it('on an unprefixed URL, ?lang= beats saved preference, which beats the browser', () => {
    expect(
      resolveClientLanguage({
        pathname: '/',
        search: '?lang=ar',
        saved: 'en',
        cookieLang: 'fr',
        navigatorLanguages: ['ur-PK'],
      }),
    ).toBe('ar');
    expect(
      resolveClientLanguage({
        pathname: '/',
        saved: 'fr',
        cookieLang: 'ar',
        navigatorLanguages: ['ur-PK'],
      }),
    ).toBe('fr');
    expect(
      resolveClientLanguage({
        pathname: '/',
        cookieLang: 'ur',
        navigatorLanguages: ['ar-SA'],
      }),
    ).toBe('ur');
    expect(
      resolveClientLanguage({
        pathname: '/',
        navigatorLanguages: ['ar-SA', 'ar', 'en'],
      }),
    ).toBe('ar');
    expect(
      resolveClientLanguage({
        pathname: '/',
        navigatorLanguages: ['ur-PK', 'en'],
      }),
    ).toBe('ur');
  });

  it('reads only a supported asrar_lang cookie', () => {
    expect(readLanguageCookie(`${LANGUAGE_COOKIE}=ar; other=1`)).toBe('ar');
    expect(readLanguageCookie(`foo=bar; ${LANGUAGE_COOKIE}=ur`)).toBe('ur');
    expect(readLanguageCookie(`${LANGUAGE_COOKIE}=de`)).toBeNull();
    expect(readLanguageCookie('')).toBeNull();
  });
});

describe('middleware detection is SEO-safe', () => {
  it('sets the language cookie from Accept-Language without redirecting /', async () => {
    const cases: Array<[string, string]> = [
      ['ar-SA,ar;q=0.9,en;q=0.8', 'ar'],
      ['ur-PK,ur;q=0.9,en;q=0.8', 'ur'],
      ['fr-SN,fr;q=0.9', 'fr'],
      ['en-US,en;q=0.9', 'en'],
    ];
    for (const [header, lang] of cases) {
      const res = await middleware(
        new NextRequest('https://www.asrar.app/', {
          headers: { 'accept-language': header },
        }),
      );
      expect(res.status, header).toBe(200);
      expect(res.headers.get('location'), header).toBeNull();
      expect(res.cookies.get(LANGUAGE_COOKIE)?.value, header).toBe(lang);
    }
  });

  it('does not override a saved cookie or an explicit locale URL', async () => {
    const saved = await middleware(
      new NextRequest('https://www.asrar.app/', {
        headers: { 'accept-language': 'ar-SA', cookie: `${LANGUAGE_COOKIE}=en` },
      }),
    );
    expect(saved.status).toBe(200);
    expect(saved.headers.get('location')).toBeNull();
    expect(saved.cookies.get(LANGUAGE_COOKIE)?.value).toBe('en');

    for (const path of ['/fr', '/ar', '/ur', '/fr/abjad', '/ar/abjad', '/ur/abjad']) {
      const res = await middleware(
        new NextRequest(`https://www.asrar.app${path}`, {
          headers: { 'accept-language': 'en-US,en;q=0.9' },
        }),
      );
      expect(res.status, path).toBe(200);
      expect(res.headers.get('location'), path).toBeNull();
    }
  });

  it('still 301s legacy ?lang=fr on a localized EN URL, and honours ?lang=ur on the cookie', async () => {
    const fr = await middleware(new NextRequest('https://www.asrar.app/?lang=fr'));
    expect(fr.status).toBe(301);
    expect(fr.headers.get('location')).toBe('https://www.asrar.app/fr');

    const ur = await middleware(new NextRequest('https://www.asrar.app/?lang=ur'));
    expect(ur.status).toBe(200);
    expect(ur.headers.get('location')).toBeNull();
    expect(ur.cookies.get(LANGUAGE_COOKIE)?.value).toBe('ur');
  });
});
