import { describe, expect, it } from 'vitest';
import { untilStart } from './until';

const HOUR = 3_600_000;
const at = Date.UTC(2026, 5, 22, 16);
const text = (hours: number, locale = 'pl') => untilStart(at, at - hours * HOUR, locale);

describe('untilStart', () => {
  it('counts whole days, and hours in the last day and a half', () => {
    expect(text(72)).toEqual({ kind: 'words', text: 'za 3 dni' });
    expect(text(72, 'en')).toEqual({ kind: 'words', text: 'in 3 days' });
    expect(text(36)?.text).toBe('za 2 dni');
    expect(text(30)?.text).toBe('za 30 godzin');
  });
  it('is a clock on the last day', () => {
    expect(text(22 + 50 / 60 + 47 / 3600)).toEqual({ kind: 'clock', text: '22:50:47' });
    expect(text(0.1)).toEqual({ kind: 'clock', text: '06:00' });
  });
  it('is nothing once the match has started', () => {
    expect(text(0)).toBeNull();
    expect(text(-1)).toBeNull();
  });
});
