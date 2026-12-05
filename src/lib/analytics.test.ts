import { afterEach, describe, expect, it, vi } from 'vitest';
import { EVENT_SCHEMA, sanitizeEventParams, trackEvent } from './analytics';

describe('analytics allow-list', () => {
  it('keeps allow-listed enum params', () => {
    expect(sanitizeEventParams('calculation_complete', { tool: 'burj', lang: 'ar' })).toEqual({ tool: 'burj', lang: 'ar' });
    expect(sanitizeEventParams('share_click', { tool: 'burj', method: 'whatsapp' })).toEqual({ tool: 'burj', method: 'whatsapp' });
    expect(sanitizeEventParams('language_switch', { from: 'en', to: 'fr' })).toEqual({ from: 'en', to: 'fr' });
    expect(sanitizeEventParams('related_tool_click', { from_tool: 'burj', to_tool: 'abjad' })).toEqual({ from_tool: 'burj', to_tool: 'abjad' });
    expect(sanitizeEventParams('install_app_click', { store: 'google_play', lang: 'ar', page: 'burj' })).toEqual({ store: 'google_play', lang: 'ar', page: 'burj' });
    expect(sanitizeEventParams('donation_click', { location: 'sadaqa', locale: 'ar' })).toEqual({ location: 'sadaqa', locale: 'ar' });
    expect(sanitizeEventParams('donation_click', { location: 'dashboard', locale: 'ur' })).toEqual({ location: 'dashboard', locale: 'ur' });
  });

  it('strips any param that is not on the allow-list (user input never gets through)', () => {
    const leaky = {
      tool: 'burj',
      lang: 'en',
      name: 'محمد',
      mother_name: 'فاطمة',
      dob: '1990-01-01',
      location: '14.69,-17.44',
      latitude: 14.69,
      text: 'anything typed',
      result: 'Aquarius',
      page_location: 'https://www.asrar.app/?name=x',
    };
    expect(sanitizeEventParams('calculation_complete', leaky)).toEqual({ tool: 'burj', lang: 'en' });
    expect(
      sanitizeEventParams('install_app_click', {
        store: 'google_play',
        lang: 'ur',
        page: 'abjad',
        name: 'محمد',
        mother_name: 'فاطمة',
        href: 'https://play.google.com/store/apps/details?id=com.zaibaitech.asrariya&name=x',
      }),
    ).toEqual({ store: 'google_play', lang: 'ur', page: 'abjad' });
  });

  it('strips allow-listed keys whose value is not one of the fixed enums', () => {
    expect(sanitizeEventParams('calculation_complete', { tool: 'محمد', lang: 'xx' })).toEqual({});
    expect(sanitizeEventParams('share_click', { tool: 'burj', method: 'https://evil.example/?q=name' })).toEqual({ tool: 'burj' });
    expect(sanitizeEventParams('calculation_complete', { tool: { toString: () => 'burj' }, lang: 1 })).toEqual({});
    expect(
      sanitizeEventParams('donation_click', {
        location: 'https://www.gofundme.com/f/masjid-at-amdallai-hamdallah-gambia',
        locale: 'en',
      }),
    ).toEqual({ locale: 'en' });
  });

  it('rejects unknown event names and inherited keys', () => {
    expect(sanitizeEventParams('user_name_entered', { tool: 'burj' })).toBeNull();
    expect(sanitizeEventParams('__proto__', {})).toBeNull();
    expect(sanitizeEventParams('toString', {})).toBeNull();
    expect(sanitizeEventParams('calculation_complete', Object.create({ tool: 'burj' }))).toEqual({});
  });

  it('allow-list only contains short fixed identifiers', () => {
    for (const params of Object.values(EVENT_SCHEMA)) {
      for (const values of Object.values(params)) {
        for (const v of values as readonly string[]) expect(v).toMatch(/^[a-z_]{2,20}$/);
      }
    }
  });
});

describe('trackEvent', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('no-ops when window / gtag are absent', () => {
    expect(() => trackEvent('calculation_complete', { tool: 'burj', lang: 'en' })).not.toThrow();
    vi.stubGlobal('window', {});
    expect(() => trackEvent('calculation_complete', { tool: 'burj', lang: 'en' })).not.toThrow();
  });

  it('sends only sanitized params to gtag, and the bare name to Clarity', () => {
    const gtag = vi.fn();
    const clarity = vi.fn();
    vi.stubGlobal('window', { gtag, clarity });
    trackEvent('calculation_complete', { tool: 'burj', lang: 'fr', name: 'Fatima' } as never);
    expect(gtag).toHaveBeenCalledWith('event', 'calculation_complete', { tool: 'burj', lang: 'fr' });
    expect(clarity).toHaveBeenCalledWith('event', 'calculation_complete');
  });
});

describe('trackFirstCalculation', () => {
  afterEach(() => vi.unstubAllGlobals());

  function fakeStorage() {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
      setItem: (k: string, v: string) => void m.set(k, v),
    } as unknown as Storage;
  }

  it('sends first_calculation once per browser with only calculator + locale', async () => {
    const { trackFirstCalculation, FIRST_CALC_KEY } = await import('./analytics');
    const gtag = vi.fn();
    const localStorage = fakeStorage();
    vi.stubGlobal('window', { gtag, localStorage });
    trackFirstCalculation('compatibility', 'ar');
    trackFirstCalculation('burj', 'en');
    const calls = gtag.mock.calls.filter((c) => c[1] === 'first_calculation');
    expect(calls).toEqual([['event', 'first_calculation', { calculator: 'compatibility', locale: 'ar' }]]);
    expect(localStorage.getItem(FIRST_CALC_KEY)).toBe('1');
  });

  it('does not use up the flag when gtag is missing', async () => {
    const { trackFirstCalculation, FIRST_CALC_KEY } = await import('./analytics');
    const localStorage = fakeStorage();
    vi.stubGlobal('window', { localStorage });
    trackFirstCalculation('abjad', 'fr');
    expect(localStorage.getItem(FIRST_CALC_KEY)).toBeNull();
  });

  it('strips anything outside the enums', () => {
    expect(sanitizeEventParams('first_calculation', { calculator: 'burj', locale: 'ur', name: 'Ali' })).toEqual({ calculator: 'burj', locale: 'ur' });
    expect(sanitizeEventParams('first_calculation', { calculator: 'Fatima', locale: 'en' })).toEqual({ locale: 'en' });
  });
});
