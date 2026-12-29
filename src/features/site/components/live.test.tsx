// @vitest-environment jsdom
// The browser's side of the live state: it asks only while something is live or near and the window
// is looked at, and draws the page again once for each change.
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LiveState } from '../domain/live';
import { LiveProvider, useLive } from './live';

const refresh = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ refresh }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const live = (a: number, b: number): LiveState => ({
  matches: [{ id: 'a-vs-b', teams: [{ name: 'A', tag: null, logoUrl: null, score: a }, { name: 'B', tag: null, logoUrl: null, score: b }], game: a + b + 1, bestOf: 3, stream: null }], next: null,
});
const Score = () => <p>{useLive().matches.map((m) => m.teams.map((t) => t.score).join(':')).join()}</p>;
const page = (state: LiveState) => <LiveProvider tournamentId="t" state={state}><Score /></LiveProvider>;
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

let answer: LiveState | null;
let asked: string[];
let hidden: boolean;
beforeEach(() => {
  vi.useFakeTimers({ now: Date.UTC(2026, 10, 5, 18) });
  [answer, asked, hidden] = [live(0, 0), [], false];
  refresh.mockClear();
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
  vi.stubGlobal('fetch', async (url: string) => { asked.push(url); return answer ? Response.json(answer) : new Response('', { status: 500 }); });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('the live state in the browser', () => {
  it('asks every quarter of a minute while a match is played, and draws the page again once for a change', async () => {
    const { rerender } = render(page(live(0, 0)));
    await wait(15_000);
    expect(asked).toEqual(['/api/v1/live?tournamentId=t']);
    expect(refresh).not.toHaveBeenCalled();
    answer = live(1, 0);
    await wait(45_000);
    expect(asked).toHaveLength(4);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(screen.getByText('1:0')).toBeTruthy();
    // The page drawn anew holds its own state, and is the one compared from then on.
    rerender(page(live(1, 0)));
    await wait(15_000);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('asks nothing in a hidden window, and at once when it is looked at again', async () => {
    render(page(live(0, 0)));
    hidden = true;
    document.dispatchEvent(new Event('visibilitychange'));
    await wait(120_000);
    expect(asked).toHaveLength(0);
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    await wait(0);
    expect(asked).toHaveLength(1);
  });

  it('asks nothing until a quarter before the next match, nor when no match is near', async () => {
    const now = Date.now();
    answer = { matches: [], next: now + 3_600_000 };
    const { unmount } = render(page(answer));
    await wait(44 * 60_000);
    expect(asked).toHaveLength(0);
    await wait(61_000);
    expect(asked.length).toBeGreaterThan(0);
    unmount();
    asked = [];
    render(page({ matches: [], next: now + 72 * 3_600_000 }));
    await wait(3_600_000);
    expect(asked).toHaveLength(0);
  });

  it('keeps the page as it was drawn when the endpoint is down', async () => {
    answer = null;
    render(page(live(1, 1)));
    await wait(30_000);
    expect(asked).toHaveLength(2);
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.getByText('1:1')).toBeTruthy();
  });
});
