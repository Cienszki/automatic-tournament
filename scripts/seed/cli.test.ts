// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { seedOptions } from './cli';
import { FACTS } from './facts';
import { buildSeed } from './index';

describe('db:seed options', () => {
  it('writes every fact unless told otherwise', () => {
    expect(seedOptions([])).toEqual({ facts: [...FACTS], rest: [] });
    expect(seedOptions(['--facts', 'none', '--only', 'seed-liga'])).toEqual({ facts: [], rest: ['--only', 'seed-liga'] });
    expect(seedOptions(['--fact', 'walkover', '--fact', 'casters']).facts).toEqual(['walkover', 'casters']);
    expect(seedOptions(['--facts', 'prizes,cards']).facts).toEqual(['prizes', 'cards']);
    expect(() => seedOptions(['--fact'])).toThrow(/--fact takes/);
  });
});

describe('the registration phase', () => {
  it('has sign-ups that end, so a page can count the time left; the other phases have none', () => {
    const now = new Date('2026-12-01T12:00:00Z');
    const end = (phase: string) => buildSeed({ now, only: ['seed-mmr'], phases: { 'seed-mmr': phase } }).tournaments[0].settings?.registration.closesAt;
    expect(end('registration')).toBe('2026-12-11T00:00:00.000Z');
    expect(end('draw')).toBeUndefined();
  });
});
