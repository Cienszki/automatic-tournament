// Drużyny as a visitor uses it, on the shapes the server gives: the band (every team in it, the chosen
// one a header, each a link), the line-up and the player's panel, the matches (one open series, the
// others open on a click), the chart's own sums, and the notes.
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import messages from '../../../../messages/pl.json';
import { bandTeams, nameFits } from '../domain/band';
import { openingTeam } from '../domain/directory';
import type { PlayerPage } from '../domain/player-page';
import { playerPage } from '../domain/player-page';
import { findPlayer, type Season } from '../domain/season';
import { teamPage } from '../domain/team-page';
import { aMatchRow, aMemberRow, aModel, aSeason, aTeamRow, five, someRows, WORDS } from '../domain/testing';
import { scaleOf, seriesOf } from './HistoryChart';
import { PlayerPanel } from './PlayerPanel';
import { SignUpsStrip } from './SignUpsStrip';
import { Style } from './Style';
import { TeamColumns } from './TeamColumns';
import { TeamsSection } from './TeamsSection';

const frame = vi.hoisted(() => ({
  here: { kind: 'teams' } as { kind: string; id?: string; team?: string }, going: null as unknown, go: vi.fn(), setBeside: vi.fn(), visitor: { places: { team: null as unknown } },
}));
vi.mock('@/features/site/frame', async () => {
  const { pathOf } = await vi.importActual<typeof import('@/features/site')>('@/features/site');
  return { useFrame: () => ({ ...frame, href: (place: Parameters<typeof pathOf>[0]) => `/liga${pathOf(place)}` }) };
});
const router = vi.hoisted(() => ({ prefetch: vi.fn(), push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => '/liga/teams' }));
vi.mock('@/context/TournamentContext', () => ({ useTournament: () => ({ theme: { headingColor: '#aabbcc' } }) }));

const THEME = { fonts: { header: 'Inter', body: 'Inter' } } as unknown as Parameters<typeof bandTeams>[2];
const at = (day: number) => `2026-03-${String(day).padStart(2, '0')}T18:00:00.000Z`;
const played = (id: string, day: number) => aMatchRow({ id, status: 'completed', scheduledAt: at(day), scoreA: 2, scoreB: 0 });
const model = aModel(['m1', 'm2'].flatMap((match, i) => [1, 2].map((n) => ({ id: `${match}g${n}`, match, radiant: 'a', dire: 'b', radiantWin: true, start: Date.parse(at(1 + i * 7)) / 1000 + n * 3600 }))));
const rows = someRows({
  teams: [aTeamRow({ id: 'a', name: 'Alfa', tag: 'ALF', captainDiscord: 'kapitan', motto: 'Jazda' }), aTeamRow({ id: 'b', name: 'Beta', status: 'banned' }), aTeamRow({ id: 'c', name: 'Gamma' })],
  members: [...five('a', { mmr: 5000 }), aMemberRow({ id: 'zapas', teamId: 'a', kind: 'substitute' }), ...five('b'), ...five('c')],
});
const matches = [played('m1', 1), played('m2', 8), aMatchRow({ id: 'm3', scheduledAt: at(20) })];
const SEASON = aSeason({ rows, matches, model });

interface Shown { season?: Season; team?: string; player?: string; signUps?: Parameters<typeof TeamsSection>[0]['signUps'] }

function show({ season = SEASON, team = 'a', player, signUps = null }: Shown = {}) {
  const page = teamPage(season, WORDS, team);
  let panel: ReactNode = null;
  if (player) {
    const p: PlayerPage = playerPage(season, WORDS, findPlayer(season, team, player)!);
    panel = <PlayerPanel page={p} faces={{}} fits={nameFits(THEME, [p.name])} />;
  }
  return render(
    <NextIntlClientProvider locale="pl" messages={{ teamPage: messages.teamPage }}>
      <div className="site">
        <TeamsSection teams={bandTeams(season, 'pl', THEME)} opening={openingTeam(season, bandTeams(season, 'pl', THEME))} mmrCap={null} signUps={signUps} registerHref="/liga/register">
          <TeamColumns page={page} faces={{}} fits={nameFits(THEME, page.players.map((p) => p.name))} drawn={season.drawn} played={season.model !== null}>{panel}</TeamColumns>
        </TeamsSection>
      </div>
    </NextIntlClientProvider>,
  );
}
beforeEach(() => { frame.here = { kind: 'team', id: 'alfa' }; frame.going = null; frame.visitor.places.team = null; });
afterEach(() => { vi.clearAllMocks(); vi.useRealTimers(); });

const beside = () => frame.setBeside.mock.calls.map(([x]) => x).filter(Boolean).at(-1);
const band = () => screen.getAllByRole('navigation', { name: 'Drużyny' });

describe('the band', () => {
  it('has a link to every team but the chosen one, which is the header', () => {
    show();
    const [stripes, row] = band();
    expect(within(stripes).getAllByRole('link').map((a) => [a.getAttribute('aria-label'), a.getAttribute('href')])).toEqual([['Beta', '/liga/teams/beta'], ['Gamma', '/liga/teams/gamma']]);
    expect(within(stripes).getByRole('heading', { level: 1 }).textContent).toBe('Alfa');
    // The row of a small window has them all, the chosen one marked.
    expect(within(row).getAllByRole('link')).toHaveLength(3);
    expect(within(row).getByRole('link', { current: 'page' }).getAttribute('href')).toBe('/liga/teams/alfa');
  });

  it('leads a member of a team on to their next rival, or to their own team when there is none', () => {
    frame.here = { kind: 'teams' };
    show().unmount();
    expect(frame.go).not.toHaveBeenCalled();
    frame.visitor.places.team = { id: 'b', slug: 'beta' };
    show().unmount();
    expect(frame.go).toHaveBeenLastCalledWith('/liga/teams/alfa', { replace: true });
    frame.visitor.places.team = { id: 'c', slug: 'gamma' };
    show();
    expect(frame.go).toHaveBeenLastCalledWith('/liga/teams/gamma', { replace: true });
  });

  it('opens with who plays next, and with the winner once all is played', () => {
    const open = (season: Season) => openingTeam(season, bandTeams(season, 'pl', THEME));
    expect(open(SEASON)).toBe('a');
    const over = aSeason({ rows, matches: matches.slice(0, 2), model, places: { c: [1, 1], a: [2, 2] } });
    expect(open(over)).toBe('c');
    show({ season: over, team: 'c' });
    frame.here = { kind: 'team', id: 'alfa' };
  });

  it('opens with the first team on Drużyny itself, and shows the asked-for one before its page is here', () => {
    frame.here = { kind: 'teams' };
    const { unmount } = show();
    expect(within(band()[0]).getByRole('heading', { level: 1 }).textContent).toBe('Alfa');
    unmount();
    frame.going = { kind: 'team', id: 'gamma' };
    const { container } = show();
    expect(within(band()[0]).getByRole('heading', { level: 1 }).textContent).toBe('Gamma');
    expect(container.querySelector('.tm-cols')!.hasAttribute('data-late')).toBe(true);
  });

  it('greys a banned team and says why, in words', () => {
    frame.here = { kind: 'team', id: 'beta' };
    const { container } = show({ team: 'b' });
    expect(within(band()[0]).getByText('Zbanowana')).toBeTruthy();
    expect(container.querySelector('.tm-stripe[aria-current]')!.hasAttribute('data-out')).toBe(true);
  });

  it('leaves a rejected team out, but for its own page', () => {
    const season = aSeason({ rows: { ...rows, teams: rows.teams.map((x) => (x.id === 'b' ? { ...x, status: 'rejected' as const } : x)) }, matches, model });
    const { unmount } = show({ season });
    expect(within(band()[0]).getAllByRole('link').map((a) => a.getAttribute('aria-label'))).toEqual(['Gamma']);
    expect(within(band()[1]).getAllByRole('link')).toHaveLength(2);
    expect(beside()).toMatchObject({ next: { kind: 'team', id: 'gamma' } });
    unmount();
    frame.here = { kind: 'team', id: 'beta' };
    const { container } = show({ season, team: 'b' });
    expect(within(band()[0]).getByRole('heading', { level: 1 }).textContent).toBe('Beta');
    expect(within(band()[0]).getByText('Odrzucona')).toBeTruthy();
    expect(container.querySelector('.tm-stripe[aria-current]')!.hasAttribute('data-out')).toBe(true);
  });

  it('fades the logo into the header, a photo’s too, but no flag nor one on white', () => {
    const logo = 'https://x/a.png';
    const drawn = { background: '#101010', x: [0, 1] as [number, number], y: [0, 1] as [number, number] };
    for (const [crest, marks] of [[{ flag: false }, 1], [{ flag: true }, 0], [drawn, 1], [{ ...drawn, background: '#fefefe' }, 0]] as const) {
      const season = aSeason({ rows: { ...rows, teams: rows.teams.map((x) => (x.id === 'a' ? { ...x, logoUrl: logo, crest: { logo, ratio: 1, ...crest } } : x)) }, matches, model });
      const { container, unmount } = show({ season });
      expect(container.querySelectorAll('.tm-stripe .tm-backdrop-mark')).toHaveLength(marks);
      unmount();
    }
  });

  it('fetches a team’s page when the pointer reaches its stripe, not before', () => {
    show();
    expect(router.prefetch).not.toHaveBeenCalled();
    fireEvent.pointerEnter(within(band()[0]).getByRole('link', { name: 'Beta' }));
    expect(router.prefetch).toHaveBeenCalledWith('/liga/teams/beta');
  });

  it('copies the captain’s Discord name', async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    show();
    const button = within(band()[0]).getByRole('button', { name: /kapitan/ });
    await act(async () => { fireEvent.click(button); });
    expect(writeText).toHaveBeenCalledWith('kapitan');
    expect(button.getAttribute('data-tip')).toBe('Skopiowano');
    vi.unstubAllGlobals();
  });
});

describe('← and →, and a swipe', () => {
  it('lead to the teams on both sides, and to the players on both sides while one is open', () => {
    frame.here = { kind: 'team', id: 'beta' };
    const { unmount } = show({ team: 'b' });
    expect(beside()).toMatchObject({ prev: { kind: 'team', id: 'alfa' }, next: { kind: 'team', id: 'gamma' } });
    unmount();
    frame.here = { kind: 'player', team: 'alfa', id: 'a2' };
    show({ player: 'a2' });
    expect(beside()).toMatchObject({ prev: { kind: 'player', id: 'a1' }, next: { kind: 'player', id: 'a3' }, replace: true });
  });

  it('a swipe to the left opens the next team; a mostly downward one is a scroll', () => {
    const { container } = show();
    const root = container.querySelector('.tm-cols')!;
    const swipe = (x: number, y: number) => {
      fireEvent.touchStart(root, { touches: [{ clientX: 300, clientY: 300 }] });
      fireEvent.touchEnd(root, { changedTouches: [{ clientX: 300 + x, clientY: 300 + y }] });
    };
    swipe(-100, 90);
    swipe(-40, 0);
    expect(frame.go).not.toHaveBeenCalled();
    swipe(-100, 10);
    expect(frame.go).toHaveBeenCalledWith('/liga/teams/beta');
  });

  it('is left to what scrolls sideways under the finger, and a touch the browser took is none', () => {
    const { container } = show();
    const root = container.querySelector<HTMLElement>('.tm-cols')!;
    const swipe = (cancelled = false) => {
      fireEvent.touchStart(root, { touches: [{ clientX: 300, clientY: 300 }] });
      if (cancelled) fireEvent.touchCancel(root);
      fireEvent.touchEnd(root, { changedTouches: [{ clientX: 200, clientY: 300 }] });
    };
    swipe(true);
    root.style.overflowX = 'auto';
    vi.spyOn(root, 'scrollWidth', 'get').mockReturnValue(900);
    vi.spyOn(root, 'clientWidth', 'get').mockReturnValue(300);
    swipe();
    expect(frame.go).not.toHaveBeenCalled();
    root.style.overflowX = '';
    swipe();
    expect(frame.go).toHaveBeenCalledOnce();
  });
});

describe('the line-up', () => {
  it('links each player’s panel, and an open player’s row closes it', () => {
    const { unmount } = show();
    expect(screen.getByRole('link', { name: /a1/ }).getAttribute('href')).toBe('/liga/teams/alfa/players/a1');
    expect(screen.getByText('zapas').closest('a')!.getAttribute('href')).toBe('/liga/teams/alfa/players/zapas');
    unmount();
    frame.here = { kind: 'player', team: 'alfa', id: 'a1' };
    show({ player: 'a1' });
    const row = document.querySelector('.tm-player[aria-current]')!;
    expect(row.getAttribute('href')).toBe('/liga/teams/alfa');
    expect(document.querySelectorAll('.tm-player[data-site-replace]')).toHaveLength(4);
  });

  it('writes a dash for a player without points, once others have them', () => {
    show({ season: aSeason({ rows: { ...rows, members: [...five('a').slice(0, 4), aMemberRow({ id: 'nowy', teamId: 'a', position: 'hard_support' }), ...five('b'), ...five('c')] }, matches, model }) });
    const scores = [...document.querySelectorAll('.tm-score')].map((x) => x.textContent);
    expect(scores).toHaveLength(5);
    expect(scores[4]).toBe('–');
    expect(scores[0]).toMatch(/^\d+\.\d$/);
  });
});

describe('Styl gry', () => {
  it('has shares that add up to 100', () => {
    const style = { ...teamPage(SEASON, WORDS, 'a').style!, games: 8, radiant: 1, firstPick: { n: 3, of: 8 } };
    render(<NextIntlClientProvider locale="pl" messages={{ teamPage: messages.teamPage }}><Style style={style} faces={{}} /></NextIntlClientProvider>);
    expect([...document.querySelectorAll('.tm-split-names b')].map((x) => x.textContent)).toEqual(['13%', '87%', '38%', '62%']);
  });
});

describe('the matches', () => {
  it('open the latest series, and another on a click, one at a time', () => {
    show();
    const series = () => [...document.querySelectorAll('.tm-series')].map((x) => x.hasAttribute('data-open'));
    expect(series()).toEqual([true, false]);
    const rows = () => [...document.querySelectorAll<HTMLElement>('.tm-series button.tm-over-all')];
    fireEvent.click(rows()[1]);
    expect(series()).toEqual([false, true]);
    // The same click closes it again: a line never leads away, "Zobacz mecz" does.
    fireEvent.click(rows()[1]);
    expect(series()).toEqual([false, false]);
    expect([...document.querySelectorAll('.tm-see')].map((a) => a.getAttribute('href'))).toEqual(['/liga/matches/m2', '/liga/matches/m1']);
  });

  it('say how long until the next one, for as long as it can still be starting', () => {
    vi.useFakeTimers({ now: Date.parse(at(20)) - 3 * 86_400_000 });
    const { unmount } = show();
    expect(document.querySelector('.tm-next-until')?.textContent).toBe('za 3 dni');
    unmount();
    vi.setSystemTime(Date.parse(at(20)) + 60_000);
    show().unmount();
    vi.setSystemTime(Date.parse(at(25)));
    show();
    expect(document.querySelector('.tm-next-until')).toBeNull();
  });
});

describe('the sign-ups', () => {
  const signUps = { taken: 3, places: 16, open: true, closes: { at: '2026-05-01T18:00:00.000Z', when: 'pt 1 maja, 20:00' } };
  const season = aSeason({ rows, status: 'registration' });

  it('invite a visitor without a team until their end', () => {
    vi.useFakeTimers({ now: Date.parse('2026-04-20T18:00:00.000Z') });
    const { unmount } = show({ season, signUps });
    expect(screen.getByText('3 / 16')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Zgłoś|Zapisz/ }).getAttribute('href')).toBe('/liga/register');
    unmount();
    frame.visitor.places.team = { id: 'a' };
    const mine = show({ season, signUps });
    expect(screen.queryByRole('link', { name: /Zgłoś|Zapisz/ })).toBeNull();
    mine.unmount();
    frame.visitor.places.team = null;
    vi.setSystemTime(Date.parse('2026-05-01T18:00:01.000Z'));
    show({ season, signUps });
    expect(screen.queryByRole('link', { name: /Zgłoś|Zapisz/ })).toBeNull();
  });
});

describe('the time left of the sign-ups', () => {
  const signUps = { taken: 3, places: 16, open: true, closes: { at: '2026-05-01T18:00:00.000Z', when: 'pt 1 maja, 20:00' } };
  const strip = <NextIntlClientProvider locale="pl" messages={{ teamPage: messages.teamPage }}><SignUpsStrip signUps={signUps} registerHref="/liga/register" /></NextIntlClientProvider>;

  it('is the browser’s, in a room the server’s page keeps for it', () => {
    vi.useFakeTimers({ now: Date.parse('2026-04-28T18:00:00.000Z') });
    expect(renderToString(strip)).toContain('<span class="tm-signups-left">\u00a0</span>');
    render(strip);
    const room = () => document.querySelector('.tm-signups-left')!.textContent;
    expect(room()).toBe('· za 3 dni');
    expect(document.querySelector('.tm-signups-until')!.textContent).toBe('Zapisy do pt 1 maja, 20:00 · za 3 dni');
    act(() => { vi.setSystemTime(Date.parse('2026-05-01T16:59:59.000Z')); vi.advanceTimersByTime(1000); });
    expect(room()).toBe('· 1:00:00');
  });
});

describe('the chart of a player’s games', () => {
  const games = playerPage(SEASON, WORDS, findPlayer(SEASON, 'a', 'a1')!).games;

  it('joins the games of one match, whose rival stands once', () => {
    expect(seriesOf(games).map((s) => [s.from, s.to, s.game.match])).toEqual([[0, 1, 'm1'], [2, 3, 'm2']]);
  });

  it('is drawn from zero, or from the worst game under it, to the best', () => {
    const up = scaleOf([3, 17]);
    expect([up.at(0), up.at(17), up.ticks]).toEqual([1, 0, [0, 5, 10, 15]]);
    const under = scaleOf([-6, 9]);
    expect([under.at(-6), under.at(9), under.ticks]).toEqual([1, 0, [-5, 0, 5]]);
    expect(scaleOf([]).ticks).toEqual([0]);
  });

  it('tells the best game first, then the one under the pointer; each leads to its match', () => {
    frame.here = { kind: 'player', team: 'alfa', id: 'a1' };
    show({ player: 'a1' });
    const dots = [...document.querySelectorAll('.tm-dot')];
    expect(dots).toHaveLength(4);
    fireEvent.pointerEnter(dots[3]);
    expect(dots[3].hasAttribute('data-on')).toBe(true);
    expect(document.querySelector('.tm-detail')!.getAttribute('href')).toBe('/liga/matches/m2');
  });
});
