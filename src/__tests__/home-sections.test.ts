import { describe, it, expect } from 'vitest';
import { getHomeSections, getHomeSectionIndex } from '@/context/HomeNavigationContext';

describe('getHomeSections', () => {
  it('includes optional sections only when they apply', () => {
    expect(getHomeSections({ pickemEnabled: true, signedIn: true })).toEqual(
      ['start', 'cards', 'pickem', 'my-team'],
    );
    expect(getHomeSections({ pickemEnabled: false, signedIn: false })).toEqual(
      ['start', 'cards'],
    );
  });
});

describe('getHomeSectionIndex', () => {
  it('keeps the fixed sections in place', () => {
    for (const pickemEnabled of [true, false]) {
      // Terminarz, Drużyny, Tabela and Statystyki are pages of their own (WP-09c to WP-09f)
      for (const view of ['schedule', 'teams', 'groups', 'playoffs', 'stats', 'rankings']) expect(getHomeSectionIndex(view, { pickemEnabled }), view).toBeUndefined();
      expect(getHomeSectionIndex('cards', { pickemEnabled })).toBe(1);
    }
  });

  it('moves the account section up when Pick\'em is disabled', () => {
    expect(getHomeSectionIndex('my-team', { pickemEnabled: true })).toBe(3);
    expect(getHomeSectionIndex('my-team', { pickemEnabled: false })).toBe(2);
  });

  it('has no index for a disabled Pick\'em, unknown views or the account section when signed out', () => {
    expect(getHomeSectionIndex('pickem', { pickemEnabled: false })).toBeUndefined();
    expect(getHomeSectionIndex('nonsense', { pickemEnabled: true })).toBeUndefined();
    expect(getHomeSectionIndex('my-team', { pickemEnabled: true, signedIn: false })).toBeUndefined();
  });
});
