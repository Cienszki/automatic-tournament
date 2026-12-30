// A bracket as the server draws it, and what the keyboard and a finger get of it: the light over
// the teams' roads and the names of the teams that can still come.
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import messages from '../../../../messages/pl.json';
import { day, matchRow, played, testView } from '@/features/schedule/testing';
import { Bracket } from './Bracket';

vi.mock('next/navigation', () => ({ useRouter: () => ({ prefetch: vi.fn() }) }));

type Over = Parameters<typeof matchRow>[0];
/** Two openers, the final their winners play and the losers' match under it. */
const draw = (first: Partial<Over> = {}) => {
  const m = (id: string, side: 'upper' | 'lower' | 'final', round: number, position: number, over: Partial<Over>) => matchRow({ stageId: 'playoffs', bracketSide: side, round, bracketPosition: position, ...over, id });
  const view = testView('mmr-limited', [
    m('u1', 'upper', 1, 1, { nextWinnerMatchId: 'f', nextWinnerSlot: 'a', nextLoserMatchId: 'l1', nextLoserSlot: 'a', ...first }),
    m('u2', 'upper', 1, 2, { teamAId: 'c', teamBId: 'd', nextWinnerMatchId: 'f', nextWinnerSlot: 'b', nextLoserMatchId: 'l1', nextLoserSlot: 'b', scheduledAt: null, scheduleState: 'unscheduled', deadlineAt: day(23) }),
    m('l1', 'lower', 1, 1, { teamAId: null, teamBId: null }),
    m('f', 'final', 1, 1, { teamAId: null, teamBId: null }),
  ]);
  return render(
    <NextIntlClientProvider locale="pl" messages={{ schedule: messages.schedule, rounds: messages.rounds, tables: messages.tables }}>
      <Bracket view={view} matches={view.season.matches} champion={null} />
    </NextIntlClientProvider>,
  );
};
const box = (id: string) => document.querySelector<HTMLElement>(`[data-m="${id}"]`)!;
const light = () => [...document.querySelectorAll('.bk > style')].map((s) => s.textContent).join('');

/** The focus comes to an element: by the keyboard, or with a click (jsdom does not tell the two apart). */
const focus = (el: HTMLElement, keyboard: boolean) => {
  const matches = vi.spyOn(el, 'matches').mockImplementation((s) => (s === ':focus-visible' ? keyboard : Element.prototype.matches.call(el, s)));
  act(() => el.focus());
  expect(matches).toHaveBeenCalledWith(':focus-visible');
};

describe('a bracket', () => {
  it('has a row of its rounds for a phone: the parts of a double bracket and the rounds of the part that is shown', () => {
    draw();
    const row = screen.getByRole('group', { name: 'Rundy' });
    expect(within(row).getAllByRole('button').map((b) => b.textContent)).toEqual(['Górna', 'Dolna', 'Finał', expect.any(String)]);
    expect(within(row).getByRole('button', { name: 'Górna' })).toHaveAttribute('aria-current', 'true');
    expect(document.querySelectorAll('.pg-page')).toHaveLength(3);
  });

  beforeAll(() => { if (!globalThis.CSS?.escape) vi.stubGlobal('CSS', { escape: (s: string) => s }); });

  it('writes when a match is played with the month’s name, and the deadline of one without a time', () => {
    draw({ scheduledAt: day(20, 3) });
    expect(within(box('u1')).getByText('niedz 12 lip, 21:00')).toBeInTheDocument();
    // A card without a head writes the day and the hour in its two rows.
    expect(within(box('u1')).getByText('12 lip')).toBeInTheDocument();
    expect(within(box('u2')).getAllByText('do 15 lip')).toHaveLength(2);
  });

  it('with the keyboard on a match lights the roads of both teams, as the pointer does of one', () => {
    draw();
    const link = within(box('u1')).getByRole('link');
    focus(link, true);
    for (const team of ['a', 'b']) expect(light()).toContain(`[data-team="${team}"]`);
    expect(light()).not.toContain('[data-team="c"]');
    // Where the two can still come to: the final and, for the loser, the match under it.
    for (const id of ['f', 'l1']) expect(light()).toContain(`[data-m="${id}"]`);
    act(() => link.blur());
    expect(light()).toBe('');
    fireEvent.pointerOver(within(box('u1')).getByText('Team A'), { pointerType: 'mouse' });
    expect(light()).toContain('[data-team="a"]');
    expect(light()).not.toContain('[data-team="b"]');
  });

  it('keeps what the pointer lights when a click moves the focus', () => {
    draw();
    const link = within(box('u1')).getByRole('link');
    fireEvent.pointerOver(within(box('u1')).getByText('Team A'), { pointerType: 'mouse' });
    focus(link, false);
    expect(light()).toContain('[data-team="a"]');
    expect(light()).not.toContain('[data-team="b"]');
  });

  it('names each team that can still come, for the keyboard and a finger as well', () => {
    draw();
    const names = within(box('l1')).getAllByRole('button').map((b) => [b.getAttribute('aria-label'), b.dataset.name]);
    expect(names).toEqual(['A', 'B', 'C', 'D'].map((x) => [`Team ${x}`, `Team ${x}`]));
    focus(within(box('l1')).getAllByRole('button')[0], true);
    expect(light(), 'the match itself, whose teams nobody knows yet').toContain('[data-m="l1"]');
  });

  it('says that nobody comes down from a free pass', () => {
    draw({ ...played(0, 0), status: 'bye', teamBId: null, winnerTeamId: 'a' });
    expect(within(box('l1')).getByText('Wolny los')).toBeInTheDocument();
    expect(within(box('l1')).getAllByRole('button').map((b) => b.dataset.name)).toEqual(['Team C', 'Team D']);
    expect(screen.getAllByText('Team A').length).toBeGreaterThan(0);
  });
});
