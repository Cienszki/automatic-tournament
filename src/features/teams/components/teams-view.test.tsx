import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../../../../messages/en.json';
import pl from '../../../../messages/pl.json';
import type { Theme } from '@/platform/db/schema/json';
import type { TeamListItem } from '../domain/team-list';
import { TeamsView } from './TeamsView';

let search = '';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(search) }));
// The tournaments feature's index holds the client chrome; the view only needs its links.
vi.mock('@/features/tournaments', () => ({ tournamentHref: (t: { slug: string }, path: string) => `/${t.slug}${path}`, longestPiece: (_: unknown, style: string) => (style === 'title' ? 4.5 : 6.25) }));

const team = (o: Partial<TeamListItem> = {}): TeamListItem => ({
  id: 'a', name: 'Aniołki', logoUrl: 'https://img.test/a.png', status: 'verified', captainDiscord: null, group: null, players: [], form: [], ...o,
});

function show(teams: TeamListItem[], { locale = 'pl', status = 'active', league = false } = {}) {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'pl' ? pl : en}>
      <TeamsView tournament={{ slug: 'liga', status, theme: {} as Theme }} teams={teams} league={league} />
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  search = '';
  Element.prototype.scrollIntoView = vi.fn();
});

describe('TeamsView', () => {
  it('shows everything the old card showed, and links to the team', () => {
    const { container } = show([team({
      captainDiscord: 'kapitan', group: { name: 'Elite', tier: 1, place: 2 }, form: ['L', 'W', 'D'], status: 'banned',
      players: [{ nickname: 'Ann', position: 'carry' }, { nickname: 'Bob', position: null }],
    })], { league: true });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Drużyny');
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Aniołki');
    for (const text of ['#2', 'Elite', 'Ann', 'Bob', 'kapitan', 'Form', 'Zbanowana']) expect(screen.getByText(text)).toBeInTheDocument();
    expect([...container.querySelectorAll('[data-result]')].map((x) => x.getAttribute('data-result'))).toEqual(['L', 'W', 'D']);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/liga/teams/a');
    expect(screen.getByText('Elite').parentElement).toHaveClass('text-division-elite');
  });

  it('shows no form, place, Discord name or status badge that there is nothing to say about', () => {
    const { container } = show([team({ group: { name: 'Grupa A', tier: 1, place: null } })]);
    expect(container.querySelector('[data-result]')).toBeNull();
    expect(screen.queryByText(/#/)).toBeNull();
    expect(screen.queryByText('DISCORD')).toBeNull();
    // A group of a tournament that is not a league is no division: its tier gives no colour.
    expect(screen.getByText('Grupa A').parentElement).not.toHaveClass('text-division-elite');
  });

  it('shows the first character of a name in any script when there is no logo', () => {
    const { container } = show([team({ id: 'c', name: '龙战队', logoUrl: null }), team({ id: 'd', name: 'Команда', logoUrl: null })]);
    expect([...container.querySelectorAll('span[aria-hidden]')].map((x) => x.textContent)).toEqual(['龙', 'К']);
  });

  it('gives the title and each name the width that decides their size', () => {
    show([team()]);
    expect(screen.getByRole('heading', { level: 1 }).style.getPropertyValue('--longest')).toBe('4.50');
    expect(screen.getByRole('heading', { level: 3 }).style.getPropertyValue('--longest')).toBe('6.25');
  });

  it('dims the letter of a logo that did not load, not that of a team without one', () => {
    const { container } = show([team(), team({ id: 'b', name: 'B', logoUrl: null })]);
    const img = container.querySelector('img')!;
    fireEvent.error(img);
    const [failed, none] = [...container.querySelectorAll('span[aria-hidden]')];
    expect(failed).toHaveAttribute('data-failed');
    expect(none).not.toHaveAttribute('data-failed');
  });

  it('marks and scrolls to the team in the address only', () => {
    search = 'team=b';
    const { container } = show([team(), team({ id: 'b', name: 'B' })]);
    expect(container.querySelector('#team-card-b')).toHaveAttribute('data-highlighted');
    expect(container.querySelector('#team-card-a')).not.toHaveAttribute('data-highlighted');
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledOnce();
  });

  it('invites to register an empty tournament only while registration is open', () => {
    const { unmount } = show([], { status: 'registration' });
    expect(screen.getByText('Brak zarejestrowanych drużyn. Bądź pierwszy!')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Zarejestruj drużynę' })).toHaveAttribute('href', '/liga/register');
    unmount();
    show([], { locale: 'en' });
    expect(screen.getByText('No teams in this tournament.')).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
