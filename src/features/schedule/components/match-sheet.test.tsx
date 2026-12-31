// The sheet a match stands in: open while the address names a match, over a page that cannot be
// used meanwhile; closing it goes back to that page, or to the match's step when a link opened it.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import messages from '../../../../messages/pl.json';
import { FrameProvider, useFrame, type FrameData } from '@/features/site/frame';
import { CloseMatch, MatchSheet, NoMatch } from './match/MatchSheet';

const nav = vi.hoisted(() => ({ path: '/liga/schedule/round-1', push: vi.fn(), replace: vi.fn(), back: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path, useRouter: () => ({ push: nav.push, replace: nav.replace, back: nav.back, prefetch: vi.fn() }) }));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: null, loading: false }) }));
vi.mock('@/context/TournamentContext', () => ({ useTournament: () => ({ theme: { themeStyle: 'dark' } }) }));

const [FIRST, SECOND] = ['/liga/matches/a-vs-b', '/liga/matches/c-vs-d'];
const DATA: FrameData = {
  tournamentId: 't1', base: '/liga', name: 'Liga', features: { pickem: false, fantasy: false, cards: false }, tables: 'swiss', prizes: false,
  logos: { organizer: null, inline: null }, sponsor: null, light: false, rail: { font: null, ink: null },
};
let frame: ReturnType<typeof useFrame>;
const Probe = () => { frame = useFrame(); return null; };
const App = ({ content = true }: { content?: boolean }) => (
  <NextIntlClientProvider locale="pl" messages={{ site: messages.site, match: messages.match }}>
    <FrameProvider data={DATA}>
      <Probe />
      <div className="site-scene"><a href={FIRST}>otwórz</a></div>
      <MatchSheet background={null}>
        {content ? (
          <>
            <div className="msheet-head"><CloseMatch home="/liga/schedule/round-2" title="A – B – Liga" /></div>
            <h1 data-sheet-title tabIndex={-1}>A – B</h1>
            <a href={SECOND} data-way="next">następny</a>
          </>
        ) : <NoMatch />}
      </MatchSheet>
    </FrameProvider>
  </NextIntlClientProvider>
);

let reduced = false;
beforeEach(() => {
  nav.path = '/liga/schedule/round-1';
  [nav.push, nav.replace, nav.back].forEach((f) => f.mockReset());
  reduced = false;
  document.title = 'Runda 1 – Liga | dota2inhouse.pl';
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduced') && reduced }));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** The page, then a move to a match as the frame makes it. */
function openFromPage() {
  const view = render(<App />);
  screen.getByText('otwórz').focus();
  act(() => frame.go('/liga/matches/a-vs-b'));
  nav.path = '/liga/matches/a-vs-b';
  view.rerender(<App />);
  return view;
}
const close = () => { fireEvent.keyDown(window, { key: 'Escape' }); act(() => { vi.advanceTimersByTime(400); }); };

describe('the sheet of a match', () => {
  it('is not there on a page, though the slot still holds the last match', () => {
    render(<App />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('comes up over the page it was opened from, which waits under it unchanged', () => {
    openFromPage();
    expect(nav.push).toHaveBeenCalledWith('/liga/matches/a-vs-b', { scroll: false });
    expect(screen.getByRole('dialog').parentElement).toHaveAttribute('data-enters');
    expect(frame.here).toEqual({ kind: 'schedule', step: 'round-1' });
    expect(document.querySelector('.site-scene')).toHaveAttribute('inert');
    expect(document.activeElement).toHaveTextContent('A – B');
    expect(document.title).toBe('A – B – Liga | dota2inhouse.pl');
  });

  it('goes back to that page on Escape, and gives it its focus and title back', () => {
    const view = openFromPage();
    close();
    expect(nav.back).toHaveBeenCalledOnce();
    nav.path = '/liga/schedule/round-1';
    view.rerender(<App />);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.querySelector('.site-scene')).not.toHaveAttribute('inert');
    expect(document.activeElement).toHaveTextContent('otwórz');
    expect(document.title).toBe('Runda 1 – Liga | dota2inhouse.pl');
  });

  it('moves to the next match in place of this one, so Back always closes it', () => {
    openFromPage();
    act(() => frame.go('/liga/matches/c-vs-d'));
    expect(nav.replace).toHaveBeenCalledWith('/liga/matches/c-vs-d', { scroll: false });
    expect(nav.push).toHaveBeenCalledOnce();
    expect(frame.openedHere('c-vs-d')).toBe(true);
  });

  it('follows the links to the neighbouring matches with the arrow keys', () => {
    openFromPage();
    const clicked = vi.fn((e: Event) => e.preventDefault());
    screen.getByText('następny').addEventListener('click', clicked);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(clicked).toHaveBeenCalledOnce();
  });

  it('opened from a link stands there at once and closes to the match’s step', () => {
    nav.path = '/liga/matches/a-vs-b';
    render(<App />);
    expect(screen.getByRole('dialog').parentElement).not.toHaveAttribute('data-enters');
    close();
    expect(nav.back).not.toHaveBeenCalled();
    expect(nav.replace).toHaveBeenCalledWith('/liga/schedule/round-2', { scroll: false });
  });

  it('closes without a motion when the visitor asked for none', () => {
    reduced = true;
    openFromPage();
    fireEvent.click(screen.getAllByRole('button', { name: 'Zamknij mecz' })[0]);
    expect(nav.back).toHaveBeenCalledOnce();
  });

  it('is gone for a match the tournament does not have: the page and its keys are free', () => {
    nav.path = '/liga/matches/nope';
    const view = render(<App content={false} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.querySelector('.site-scene')).not.toHaveAttribute('inert');
    expect(document.documentElement.className).toBe('');
    close();
    expect([nav.back.mock.calls, nav.replace.mock.calls]).toEqual([[], []]);
    // A match that is there opens all the same.
    nav.path = '/liga/matches/a-vs-b';
    view.rerender(<App />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('keeps the page under it still, and the scrollbar’s place only where the page had one', () => {
    const root = document.documentElement;
    const width = vi.spyOn(root, 'clientWidth', 'get').mockReturnValue(window.innerWidth);
    const { unmount } = openFromPage();
    expect([...root.classList]).toEqual(['site-locked']);
    unmount();
    expect([...root.classList]).toEqual([]);
    width.mockReturnValue(window.innerWidth - 11);
    nav.path = '/liga/schedule/round-1';
    const again = openFromPage();
    expect([...root.classList].sort()).toEqual(['site-held', 'site-locked']);
    nav.path = '/liga/schedule/round-1';
    again.rerender(<App />);
    expect([...root.classList]).toEqual([]);
    width.mockRestore();
  });
});
