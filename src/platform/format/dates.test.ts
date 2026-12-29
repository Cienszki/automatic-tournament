import { describe, expect, it } from 'vitest';
import { dayKey, formatDate, formatDateRange, formatDay, formatDays } from './dates';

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

describe('days as words', () => {
  it('gives the day in the zone, not in UTC', () => {
    expect(dayKey('2026-06-14T22:30:00Z', 'Europe/Warsaw')).toBe('2026-06-15');
    expect(dayKey('2026-06-14T22:30:00Z', 'UTC')).toBe('2026-06-14');
  });
  it('names a month once, with room around the dash between two', () => {
    const range = (a: string, b: string, length: 'short' | 'long' = 'short') => formatDays(`2026-${a}T17:00:00Z`, `2026-${b}T17:00:00Z`, length, warsaw);
    expect([range('06-22', '06-26'), range('06-29', '07-03'), range('06-22', '06-22')]).toEqual(['22–26 cze', '29 cze – 3 lip', '22 cze']);
    expect([range('06-22', '06-26', 'long'), range('06-29', '07-03', 'long')]).toEqual(['22–26 czerwca', '29 czerwca – 3 lipca']);
  });
  it('declines May, which has no short form', () => {
    expect(formatDay('2026-05-28T17:00:00Z', 'short', warsaw)).toBe('28 maja');
    expect(formatDays('2026-05-26T17:00:00Z', '2026-05-28T17:00:00Z', 'short', warsaw)).toBe('26–28 maja');
  });
});
