import { describe, expect, it } from 'vitest';
import {
  APP_PAGES,
  PLAY_STORE_APP_URL,
  appPageFromPath,
  isAppPage,
  isHomePath,
  playStoreUrl,
} from './playStore';

describe('playStoreUrl', () => {
  it('keeps the existing Play URL as a prefix and adds UTM + referrer', () => {
    const url = playStoreUrl('ar', 'burj');
    expect(url.startsWith(PLAY_STORE_APP_URL)).toBe(true);
    const parsed = new URL(url);
    expect(parsed.searchParams.get('id')).toBe('com.zaibaitech.asrariya');
    expect(parsed.searchParams.get('utm_source')).toBe('asrar.app');
    expect(parsed.searchParams.get('utm_medium')).toBe('banner');
    expect(parsed.searchParams.get('utm_campaign')).toBe('ar_burj');
    expect(parsed.searchParams.get('referrer')).toBe(
      'utm_source=asrar.app&utm_medium=banner&utm_campaign=ar_burj',
    );
  });

  it('builds a campaign from the language and the page only', () => {
    expect(new URL(playStoreUrl('ur', 'planetary_hours')).searchParams.get('utm_campaign')).toBe(
      'ur_planetary_hours',
    );
    expect(new URL(playStoreUrl('en', 'home')).searchParams.get('utm_campaign')).toBe('en_home');
    expect(new URL(playStoreUrl('fr', 'compatibility')).searchParams.get('utm_campaign')).toBe(
      'fr_compatibility',
    );
  });
});

describe('appPageFromPath', () => {
  it('maps home mirrors and the busy tool pages, including locale prefixes', () => {
    expect(isHomePath('/')).toBe(true);
    expect(isHomePath('/ar/')).toBe(true);
    expect(isHomePath('/fr/abjad')).toBe(false);
    expect(appPageFromPath('/')).toBe('home');
    expect(appPageFromPath('/ur')).toBe('home');
    expect(appPageFromPath('/ar/name-and-mother-burj')).toBe('burj');
    expect(appPageFromPath('/ur/name-and-mother-burj/')).toBe('burj');
    expect(appPageFromPath('/fr/compatibility')).toBe('compatibility');
    expect(appPageFromPath('/ar/abjad')).toBe('abjad');
    expect(appPageFromPath('/ur/planetary-hours')).toBe('planetary_hours');
    expect(appPageFromPath('/sadaqa-of-the-day')).toBe('sadaqa');
    expect(appPageFromPath('/about')).toBe('other');
  });

  it('only accepts the fixed page ids', () => {
    expect(isAppPage('burj')).toBe(true);
    expect(isAppPage('home')).toBe(true);
    expect(isAppPage('/ar/name-and-mother-burj')).toBe(false);
    expect(isAppPage('محمد')).toBe(false);
    for (const page of APP_PAGES) expect(page).toMatch(/^[a-z_]{2,20}$/);
  });
});
