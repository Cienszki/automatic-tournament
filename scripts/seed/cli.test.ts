// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { seedOptions } from './cli';
import { FACTS } from './facts';

describe('db:seed options', () => {
  it('writes every fact unless told otherwise', () => {
    expect(seedOptions([])).toEqual({ facts: [...FACTS], rest: [] });
    expect(seedOptions(['--facts', 'none', '--only', 'seed-liga'])).toEqual({ facts: [], rest: ['--only', 'seed-liga'] });
    expect(seedOptions(['--fact', 'walkover', '--fact', 'casters']).facts).toEqual(['walkover', 'casters']);
    expect(seedOptions(['--facts', 'prizes,cards']).facts).toEqual(['prizes', 'cards']);
    expect(() => seedOptions(['--fact'])).toThrow(/--fact takes/);
  });
});
