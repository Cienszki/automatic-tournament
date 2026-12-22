import { describe, expect, it } from 'vitest';
import { barSlots, inkOn, neighbourWord, phoneCurrent, phonePlace, phoneWords } from './model';

const none = { pickem: false, fantasy: false };

describe('the phone’s places', () => {
  it('puts Start first even when the rail has the logo instead', () => {
    expect(phoneWords(['schedule', 'tables', 'teams', 'stats'], none)).toEqual(['start', 'schedule', 'tables', 'teams', 'stats']);
    expect(phoneWords(['start', 'schedule', 'tables', 'teams', 'stats'], none)).toEqual(['start', 'schedule', 'tables', 'teams', 'stats']);
  });
  it('gives Pick’em and Fantasy their own places after Statystyki, before the visitor’s own', () => {
    expect(phoneWords(['schedule', 'tables', 'teams', 'stats', 'cards', 'myteam'], { pickem: true, fantasy: true }))
      .toEqual(['start', 'schedule', 'tables', 'teams', 'stats', 'pickem', 'fantasy', 'cards', 'myteam']);
    expect(phoneWords(['schedule', 'tables', 'teams', 'stats', 'caster'], { pickem: false, fantasy: true }))
      .toEqual(['start', 'schedule', 'tables', 'teams', 'stats', 'fantasy', 'caster']);
  });
  it('marks Pick’em and Fantasy, not Statystyki, on their pages', () => {
    expect(phoneCurrent({ kind: 'pickem' }, 'stats')).toBe('pickem');
    expect(phoneCurrent({ kind: 'fantasy' }, 'stats')).toBe('fantasy');
    expect(phoneCurrent({ kind: 'stats' }, 'stats')).toBe('stats');
    expect(phoneCurrent({ kind: 'rules' }, null)).toBeNull();
  });
  it('opens a word where the rail opens it', () => {
    expect(phonePlace('tables', { kind: 'bracket' })).toEqual({ kind: 'bracket' });
    expect(phonePlace('pickem', undefined)).toEqual({ kind: 'pickem' });
    expect(phonePlace('start', undefined)).toEqual({ kind: 'start' });
  });
  it('finds the neighbouring place for a swipe, and none past the ends', () => {
    const words = phoneWords(['schedule', 'tables', 'teams', 'stats'], none);
    expect(neighbourWord(words, 'tables', 1)).toBe('teams');
    expect(neighbourWord(words, 'tables', -1)).toBe('schedule');
    expect(neighbourWord(words, 'start', -1)).toBeNull();
    expect(neighbourWord(words, 'stats', 1)).toBeNull();
    expect(neighbourWord(words, null, 1)).toBeNull();
  });
  it('fills the fifth slot with the one place left, or with Więcej for more', () => {
    expect(barSlots(['start', 'schedule', 'tables', 'teams', 'stats'])).toEqual({ main: ['schedule', 'tables', 'teams', 'stats'], rest: ['start'], fifth: 'start' });
    expect(barSlots(['start', 'schedule', 'tables', 'teams', 'stats', 'cards']).fifth).toBe('more');
    expect(barSlots(['schedule', 'tables', 'teams', 'stats']).fifth).toBeNull();
  });
  it('writes white on a dark accent and near black on a light one', () => {
    expect(inkOn('rgb(155, 17, 54)')).toBe('#fff');
    expect(inkOn('rgb(230, 0, 122)')).toBe('#fff');
    expect(inkOn('rgb(255, 214, 10)')).toBe('#0b0b10');
    expect(inkOn('rgba(120, 230, 200, 1)')).toBe('#0b0b10');
    expect(inkOn('color(srgb 1 1 1)')).toBe('#fff');
  });
});
