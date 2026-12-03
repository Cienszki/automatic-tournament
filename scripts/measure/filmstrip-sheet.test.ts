import { describe, expect, it } from 'vitest';
import { changedPercent, frameAt } from './filmstrip-sheet';

describe('filmstrip frames', () => {
  const frames = [{ t: 100 }, { t: 400 }, { t: 900 }];

  it('shows the last frame presented before a time, and none before the first', () => {
    expect(frameAt(frames, 99)).toBeUndefined();
    expect(frameAt(frames, 100)).toEqual({ t: 100 });
    expect(frameAt(frames, 899)).toEqual({ t: 400 });
    expect(frameAt(frames, 5000)).toEqual({ t: 900 });
  });

  it('counts the pixels that visibly changed and ignores compression noise', () => {
    expect(changedPercent(Uint8Array.from([0, 100, 200, 50]), Uint8Array.from([3, 110, 200, 50]))).toBe(0);
    expect(changedPercent(Uint8Array.from([0, 100, 200, 50]), Uint8Array.from([0, 160, 200, 50]))).toBe(25);
    expect(changedPercent(Uint8Array.from([0]), Uint8Array.from([0, 1]))).toBe(100);
  });
});
