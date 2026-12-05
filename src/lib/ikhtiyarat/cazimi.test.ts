import { describe, it, expect } from 'vitest';
import { evaluateElection } from './engine';
import { businessElectionConfig } from './elections/business';
import { educationElectionConfig } from './elections/education';
import { getAngularDistance, isCazimi, isCombustNotCazimi, getSeparation } from './aspects';
import { getPlanetPosition } from './ephemeris';
import type { PlanetPosition } from './ephemeris';

const pos = (planet: PlanetPosition['planet'], longitude: number, latitude?: number): PlanetPosition => ({
  planet, longitude, sign: 'aries', degreeInSign: longitude % 30, speedDegPerDay: 1, isRetrograde: false, latitude,
});

describe('cazimi (within 16′ of the Sun, true angular distance)', () => {
  it('uses latitude: 10′ apart in longitude but 1° north is NOT cazimi', () => {
    const sun = pos('Sun', 100, 0);
    const mercury = pos('Mercury', 100 + 10 / 60, 1);
    expect(getSeparation(mercury, sun) * 60).toBeCloseTo(10, 5);
    expect(getAngularDistance(mercury, sun)!).toBeGreaterThan(1);
    expect(isCazimi(mercury, sun)).toBe(false);
    expect(isCombustNotCazimi(mercury, sun)).toBe(true);
  });
  it('is cazimi inside 16′ and not outside', () => {
    const sun = pos('Sun', 100, 0);
    expect(isCazimi(pos('Mercury', 100 + 15 / 60, 0), sun)).toBe(true);
    expect(isCazimi(pos('Mercury', 100 + 17 / 60, 0), sun)).toBe(false);
  });
  it('unknown latitude is never treated as cazimi; Moon is never cazimi here', () => {
    const sun = pos('Sun', 100, 0);
    expect(isCazimi(pos('Mercury', 100.05), sun)).toBe(false);
    expect(isCazimi(pos('Moon', 100.05, 0), sun)).toBe(false);
  });
  it('matches astronomy-engine elongation for the real sky', async () => {
    const Astronomy = await import('astronomy-engine');
    const d = new Date('2026-05-14T12:00:00Z');
    const mine = getAngularDistance(getPlanetPosition('Mercury', d), getPlanetPosition('Sun', d))!;
    expect(mine).toBeCloseTo(Astronomy.AngleFromSun('Mercury' as never, d), 3);
  });
});

describe('elections no longer hard-fail a cazimi Mercury', () => {
  // Real event: Mercury 14 May 2026 passes ~9-15′ from the Sun's centre (cazimi), 10:00-18:00 UTC.
  const input = (e: 'business' | 'education') => ({
    datetime: new Date('2026-05-14T12:00:00Z'), lat: 0, lon: 0, tz: 'UTC', electionType: e,
  });
  const at12 = (windows: { time: Date; rules: { id: string; status: string; detail_en: string }[] }[]) =>
    windows.find((w) => w.time.toISOString() === '2026-05-14T12:00:00.000Z')!;

  it.each([
    ['business', businessElectionConfig, 'business-mercury-combust'],
    ['education', educationElectionConfig, 'education-mercury-combust'],
  ] as const)('%s: cazimi passes with an explanatory note', (e, cfg, id) => {
    const w = at12(evaluateElection(input(e), cfg).allWindows);
    const r = w.rules.find((x) => x.id === id)!;
    expect(r.status).toBe('pass');
    expect(r.detail_en).toMatch(/cazimi/);
    expect(r.detail_en).not.toMatch(/weakened/);
  });

  it('still hard-fails a combust (not cazimi) Mercury', () => {
    // 11 May 2026 12:00 UTC: Mercury is still within 8.5° of the Sun but outside 16′.
    const d = new Date('2026-05-11T12:00:00Z');
    const m = getPlanetPosition('Mercury', d), s = getPlanetPosition('Sun', d);
    expect(isCazimi(m, s)).toBe(false);
    expect(isCombustNotCazimi(m, s)).toBe(true);
    const res = evaluateElection({ ...input('business'), datetime: d }, businessElectionConfig);
    const w = res.allWindows.find((x) => x.time.toISOString() === '2026-05-11T12:00:00.000Z')!;
    expect(w.rules.find((x) => x.id === 'business-mercury-combust')!.status).toBe('hardfail');
  });
});
