/**
 * Hijri day-of-month for the classical calculators.
 *
 * "Days passed in the Hijri month" in the source is the Hijri day-of-month
 * (1–30), not day − 1. Dates are built from local calendar parts so the day
 * never shifts with the time zone.
 */
import { gregorianToHijri } from '@/src/lib/ikhtiyarat/hijri';

/** Local midnight of the same calendar day, shifted by whole days. */
export function localCalendarDay(date: Date, shiftDays = 0): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + shiftDays, 12, 0, 0, 0);
}

/** Parse "YYYY-MM-DD" (a date input value) as a local calendar day. */
export function parseLocalDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Hijri day of month (1–30). `offsetDays` is fixed at 0 in Phase 1. */
export function hijriDayOfMonth(date: Date, offsetDays = 0): number {
  return gregorianToHijri(localCalendarDay(date, offsetDays)).day;
}

/** For "now": after Maghrib the Islamic day has begun, so count the next civil day. */
export function hijriDayNow(now: Date, afterMaghrib: boolean, offsetDays = 0): number {
  return hijriDayOfMonth(now, offsetDays + (afterMaghrib ? 1 : 0));
}
