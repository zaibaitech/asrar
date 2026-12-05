import { describe, it, expect } from 'vitest';
import {
  getAllPlanetaryHoursForToday,
  getPlanetaryHourDataForNow,
  getPlanetaryDayFrame,
  getDayRulerAtLongitude,
} from './planetaryHours';

const MAKKAH = { lat: 21.4225, lon: 39.8262 };
const AUCKLAND = { lat: -36.8485, lon: 174.7633 };

describe('planetary day frame', () => {
  it('before sunrise the grid and the hour card describe the same planetary day', async () => {
    // Sun 6 Dec 2026 02:30 in Makkah (UTC+3) = Sat 5 Dec 23:30 UTC. Planetary day is still Saturday.
    const now = new Date('2026-12-05T23:30:00Z');
    const card = await getPlanetaryHourDataForNow(MAKKAH.lat, MAKKAH.lon, now);
    const grid = await getAllPlanetaryHoursForToday(MAKKAH.lat, MAKKAH.lon, now);
    expect(card!.dayRulerPlanet).toBe('Saturn');
    expect(grid!.dayRuler).toBe('Saturn');
    expect(grid!.currentHourIndex).toBeGreaterThanOrEqual(12); // a night hour of Saturday
    expect(grid!.hours[grid!.currentHourIndex].planet).toBe(card!.currentHour.planet);
  });

  it('after sunrise the same Sunday is Sun-ruled in both', async () => {
    const now = new Date('2026-12-06T09:00:00Z'); // 12:00 Makkah
    const card = await getPlanetaryHourDataForNow(MAKKAH.lat, MAKKAH.lon, now);
    const grid = await getAllPlanetaryHoursForToday(MAKKAH.lat, MAKKAH.lon, now);
    expect(card!.dayRulerPlanet).toBe('Sun');
    expect(grid!.dayRuler).toBe('Sun');
    expect(grid!.hours[grid!.currentHourIndex].planet).toBe(card!.currentHour.planet);
  });

  it('is independent of the device timezone (Auckland noon, Sunday)', async () => {
    const now = new Date('2026-12-05T23:00:00Z'); // Sun 6 Dec 12:00 NZDT
    const original = process.env.TZ;
    const results: string[] = [];
    for (const tz of ['UTC', 'Pacific/Auckland', 'America/New_York']) {
      process.env.TZ = tz;
      const g = await getAllPlanetaryHoursForToday(AUCKLAND.lat, AUCKLAND.lon, now);
      results.push(`${g!.dayRuler}@${g!.sunrise.toISOString()}`);
    }
    process.env.TZ = original;
    expect(new Set(results).size).toBe(1);
    expect(results[0].startsWith('Sun@')).toBe(true);
  });

  it('frame always contains now and is under ~25h wide', () => {
    for (let h = 0; h < 48; h++) {
      const now = new Date(Date.UTC(2026, 11, 5, 0, 0) + h * 3600_000);
      const f = getPlanetaryDayFrame(MAKKAH.lat, MAKKAH.lon, now)!;
      expect(f.sunrise <= now && now < f.nextSunrise).toBe(true);
      expect(f.nextSunrise.getTime() - f.sunrise.getTime()).toBeLessThan(25 * 3600_000);
    }
  });

  it('day ruler at longitude uses local solar weekday', () => {
    // 23:00 UTC Saturday is already Sunday at lon +175 but Saturday at lon 0
    const t = new Date('2026-12-05T23:00:00Z');
    expect(getDayRulerAtLongitude(t, 175)).toBe('Sun');
    expect(getDayRulerAtLongitude(t, 0)).toBe('Saturn');
  });
});
