import { describe, expect, it } from 'vitest';
import { formatDate, formatDateRange } from './dates';

const warsaw = { locale: 'pl', timeZone: 'Europe/Warsaw' };

describe('formatDate', () => {
  it('writes the date in the tournament’s language and time zone', () => {
    expect(formatDate('2026-02-04T23:30:00.000Z', 'weekday', warsaw)).toBe('czwartek, 5 lut');
    expect(formatDate('2026-02-04T23:30:00.000Z', 'time', warsaw)).toBe('00:30');
    expect(formatDate('2026-02-04T23:30:00.000Z', 'day', warsaw)).toBe('5 lut');
    expect(formatDate('2026-07-04T18:00:00.000Z', 'full', warsaw)).toBe('4 lipca 2026 20:00');
  });

  it('follows another language and zone', () => {
    expect(formatDate('2026-02-04T23:30:00.000Z', 'weekday', { locale: 'en', timeZone: 'UTC' })).toBe('Wednesday, Feb 4');
    expect(formatDate('2026-02-04T23:30:00.000Z', 'time', { locale: 'en', timeZone: 'UTC' })).toBe('23:30');
  });
});

describe('formatDateRange', () => {
  it('names one day once and a range with both ends', () => {
    expect(formatDateRange('2026-02-04T17:00:00Z', '2026-02-04T20:00:00Z', 'day', warsaw)).toBe('4 lut');
    expect(formatDateRange('2026-02-04T17:00:00Z', '2026-02-08T20:00:00Z', 'day', warsaw)).toBe('4–8 lut');
  });
});
