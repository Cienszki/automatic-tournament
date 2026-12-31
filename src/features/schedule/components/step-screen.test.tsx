// One step of Terminarz as the server draws it: what each format's page says about a match, and
// what it leaves to the browser (today, the visitor's own match).
import { render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import messages from '../../../../messages/pl.json';
import { day, matchRow, played, testView } from '../domain/testing';
import type { ScheduleView } from '../domain/view';
import { StepScreen } from './schedule/StepScreen';

const visitor = vi.hoisted(() => ({ places: { team: null as { id: string } | null, caster: false } }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ prefetch: vi.fn() }) }));
vi.mock('@/features/site/frame', () => ({ useFrame: () => ({ visitor, href: () => '/liga/caster' }) }));

const show = (view: ScheduleView, step = view.opening!) => render(
  <NextIntlClientProvider locale="pl" messages={{ schedule: messages.schedule, rounds: messages.rounds }}><StepScreen view={view} step={step} /></NextIntlClientProvider>,
);
const row = (name: string) => screen.getByRole('link', { name }).parentElement!;

describe('a step of Terminarz', () => {
  it('links a whole row to the match by its slug and marks the winner', () => {
    show(testView('swiss', [matchRow({ id: 'm1', slug: 'team-a-vs-team-b', ...played() })]));
    expect(screen.getByRole('link', { name: 'Team A – Team B' })).toHaveAttribute('href', '/liga/matches/team-a-vs-team-b');
    expect(within(row('Team A – Team B')).getByText('Team A').closest('[data-tone]')).toHaveAttribute('data-tone', 'won');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Runda 1');
  });

  it('shows a live match with its game, who casts it and the main caster’s stream', () => {
    show(testView('swiss', [matchRow({ id: 'm1', status: 'live', scoreA: 1, scoreB: 0 })], {
      casters: [{ matchId: 'm1', name: 'Dzoszkuna', streamUrl: 'https://twitch.tv/dz', isMain: true }],
    }));
    expect(screen.getByText('Na żywo · gra 2')).toBeInTheDocument();
    expect(screen.getByText('Dzoszkuna')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Oglądaj' })).toHaveAttribute('href', 'https://twitch.tv/dz');
  });

  it('calls a caster without a nickname “Caster”, and marks a stream elsewhere than on Twitch neutrally', () => {
    const live = (streamUrl: string) => testView('swiss', [matchRow({ id: 'm1', status: 'live', scoreA: 1, scoreB: 0 })], { casters: [{ matchId: 'm1', name: null, streamUrl, isMain: true }] });
    const { container, unmount } = show(live('https://youtube.com/@nick'));
    expect(screen.getByText('Caster')).toBeInTheDocument();
    const mark = () => screen.getByRole('link', { name: 'Oglądaj' }).querySelector('svg')!.getAttribute('class') ?? '';
    expect(mark()).toContain('lucide-tv');
    unmount();
    expect(container).toBeEmptyDOMElement();
    show(live('https://twitch.tv/nick'));
    expect(mark()).not.toContain('lucide-tv');
  });

  it('says that a new time was proposed for an agreed match', () => {
    show(testView('mmr-limited', [matchRow({ id: 'm1', scheduleState: 'proposed' })], { proposals: [{ matchId: 'm1', teamId: 'a', originalAt: day(0), proposedAt: day(1) }] }));
    expect(screen.getByText('Zmiana terminu')).toBeInTheDocument();
    expect(screen.getByText('18:00')).toBeInTheDocument();
  });

  it('keeps a round whose matches wait for a time, and says so', () => {
    const view = testView('swiss', [matchRow({ id: 'm1', ...played() }), matchRow({ id: 'm2', round: 2, scheduleState: 'unscheduled' })]);
    show(view, view.steps[1]);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Runda 2, Terminy nie są jeszcze ustalone');
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('marks a player’s next match for that player only, on its row or above another step', () => {
    const view = testView('swiss', [matchRow({ id: 'm1', ...played() }), matchRow({ id: 'm2', slug: 'next', round: 2, scheduledAt: day(7) })]);
    visitor.places.team = { id: 'a' };
    try {
      const { unmount } = show(view);
      expect(within(row('Team A – Team B')).getByText('Twój następny mecz')).toBeInTheDocument();
      unmount();
      show(view, view.steps[0]);
      expect(screen.getByText('Twój następny mecz').closest('a')).toHaveAttribute('href', '/liga/matches/next');
    } finally {
      visitor.places.team = null;
    }
  });

  it('offers a caster the matches nobody casts', () => {
    visitor.places.caster = true;
    try {
      show(testView('swiss', [matchRow({ id: 'm1' }), matchRow({ id: 'm2', teamAId: 'c', teamBId: 'd' })], { casters: [{ matchId: 'm2', name: 'X', streamUrl: null, isMain: true }] }));
      expect(screen.getAllByRole('link', { name: 'Castuj' }).map((a) => a.getAttribute('href'))).toEqual(['/liga/caster?match=m1']);
    } finally {
      visitor.places.caster = false;
    }
  });

  it('stands a league’s divisions side by side in their order, one without a match included', () => {
    const groups = [{ id: 'g2', name: 'Adept', tier: 2, color: null, position: 2, medalUrl: null }, { id: 'g1', name: 'Elite', tier: 1, color: '#c00', position: 1, medalUrl: null }];
    show(testView('league', [matchRow({ id: 'm1', matchday: 1, groupId: 'g1' })], { groups }));
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Elite', 'Adept']);
    expect(screen.getByText('Brak meczów')).toBeInTheDocument();
  });
});
