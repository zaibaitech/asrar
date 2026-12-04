import { describe, it, expect } from 'vitest';
import { calculateAccuratePlanetaryHours } from './planetaryHours';
import { getPlanetaryHourDataForNow } from '../lib/planetary/planetaryHours';

const MAKKAH = { lat: 21.4225, lon: 39.8262 };

describe('calculateAccuratePlanetaryHours (Divine Timing engine)', () => {
  it('pre-dawn night hours are ~1/12 of the real night, not stretched to tomorrow', () => {
    const now = new Date('2026-12-05T23:30:00Z'); // Sun 6 Dec 02:30 Makkah
    const hours = calculateAccuratePlanetaryHours(now, MAKKAH.lat, MAKKAH.lon);
    expect(hours).toHaveLength(24);
    const night = hours.filter((h) => !h.isDayHour);
    expect(night[0].durationMinutes).toBeGreaterThan(55);
    expect(night[0].durationMinutes).toBeLessThan(80);
    // 24 hours span exactly one sunrise-to-sunrise frame (< 25h)
    expect(hours[23].endTime.getTime() - hours[0].startTime.getTime()).toBeLessThan(25 * 3600_000);
  });

  it('agrees with the /planetary-hours engine on the current planet', async () => {
    for (const iso of ['2026-12-05T23:30:00Z', '2026-12-06T09:00:00Z', '2026-12-06T16:00:00Z']) {
      const now = new Date(iso);
      const hours = calculateAccuratePlanetaryHours(now, MAKKAH.lat, MAKKAH.lon);
      const cur = hours.find((h) => now >= h.startTime && now < h.endTime)!;
      const card = await getPlanetaryHourDataForNow(MAKKAH.lat, MAKKAH.lon, now);
      expect(cur.planet.name).toBe(card!.currentHour.planet);
    }
  });
});
