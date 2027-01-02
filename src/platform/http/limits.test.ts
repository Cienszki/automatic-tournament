import { describe, expect, it } from 'vitest';
import { LIMITS } from './limits';

const DAY = 24 * 60 * 60_000;

describe('the limits everybody shares', () => {
  it('leave room in the 100,000 questions a day Steam answers, when all of them are used', () => {
    // How often each asks Steam: a check of an address up to three times, a named address once.
    const asks = [[LIMITS.steamId, 3], [LIMITS.prepResolve, 1]] as const;
    const day = asks.reduce((sum, [{ shared, windowMs }, each]) => sum + shared * each * (DAY / windowMs), 0);
    expect(day).toBe(86_400);
  });
});
