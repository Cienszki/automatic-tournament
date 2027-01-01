// What a page of Statystyki offers before the first game: the one door that matters to the visitor now, and
// the organizer's own. The server's page knows neither the visitor nor the hour.
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import messages from '../../../../messages/pl.json';

const frame = vi.hoisted(() => ({ team: null as { slug: string } | null, closes: null as number | null, next: [] as { id: string }[], live: [] as { id: string }[] }));
vi.mock('@/features/site/frame', () => ({
  useFrame: () => ({ data: { base: '/liga' }, visitor: { places: { team: frame.team } }, href: (p: { kind: string; id?: string }) => `/liga/${p.kind}${p.id ? `/${p.id}` : ''}` }),
  useAhead: () => ({ closes: frame.closes, matches: frame.next }),
  useLive: () => ({ matches: frame.live }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ prefetch: () => undefined }) }));
const { NothingYet } = await import('./NothingYet');

const page = (signUps: boolean, links = {}) => (
  <NextIntlClientProvider locale="pl" messages={{ statsPages: messages.statsPages } as never}><NothingYet signUps={signUps} discord={null} trailer={null} {...links} /></NextIntlClientProvider>
);
const doors = () => screen.getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')]);

beforeEach(() => Object.assign(frame, { team: null, closes: null, next: [], live: [] }));

describe('NothingYet', () => {
  it('asks for a team while the sign-ups are open, beside the Discord and the trailer the organizer has', () => {
    frame.closes = Date.now() + 1e7;
    render(page(true, { discord: 'https://discord.gg/x', trailer: 'https://youtu.be/x' }));
    expect(screen.getByText('Statystyki pojawią się po pierwszych rozegranych grach.')).toBeTruthy();
    expect(doors()).toEqual([['Zapisz drużynę', '/liga/register'], ['Discord', 'https://discord.gg/x'], ['Zwiastun', 'https://youtu.be/x']]);
  });
  it('leads one who has a team to it, and after the sign-ups everybody to the next match, else to the schedule', () => {
    frame.team = { slug: 'moi' };
    const { unmount } = render(page(true));
    expect(doors()).toEqual([['Moja drużyna', '/liga/team/moi']]);
    unmount();
    frame.team = null;
    frame.closes = Date.now() - 1;
    frame.next = [{ id: 'm1' }];
    const over = render(page(true));
    expect(doors()).toEqual([['Następny mecz', '/liga/match/m1']]);
    over.unmount();
    frame.next = [];
    render(page(false));
    expect(doors()).toEqual([['Terminarz', '/liga/schedule']]);
  });
  it('puts a live match first', () => {
    Object.assign(frame, { live: [{ id: 'm2' }], team: { slug: 'moi' } });
    render(page(false));
    expect(doors()).toEqual([['Mecz na żywo', '/liga/match/m2']]);
  });
  it('has nothing of the clock in the first HTML', () => {
    frame.closes = Date.now() - 1;
    expect(renderToString(page(true))).toContain('Zapisz drużynę');
  });
});
