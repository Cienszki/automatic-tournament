import { render, screen } from '@testing-library/react';
import { createTranslator, NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import en from '../../../../../messages/en.json';
import pl from '../../../../../messages/pl.json';
import { METRICS } from '@/features/stats';
import { PRIZE_ROLES } from '../../domain/prize-rule';
import type { PrizeItem, RaceLine } from '../../domain/race';
import { PrizesView } from './PrizesView';

vi.mock('@/features/site', () => ({ hrefOf: (base: string, p: { kind: string; id: string; team?: string }) => `${base}/${p.kind}/${p.team ? `${p.team}/` : ''}${p.id}` }));

const item = (over: Partial<PrizeItem> = {}): PrizeItem => ({ id: 'i', name: 'Kufel', note: null, written: false, quantity: null, money: null, imageUrl: null, ...over });
const line = (over: Partial<RaceLine>): RaceLine => ({ key: JSON.stringify(over.rule ?? over.title), rule: null, title: '', items: [item()], now: { kind: 'open' }, ...over });
const team = (id: string) => ({ id: `id-${id}`, slug: id, name: `Drużyna ${id}`, tag: null, logoUrl: null });
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();

const show = (lines: RaceLine[], graphic: string | null = null, locale: 'pl' | 'en' = 'pl') => render(
  <NextIntlClientProvider locale={locale} messages={locale === 'pl' ? pl : en}><PrizesView lines={lines} graphic={graphic} base="/liga" /></NextIntlClientProvider>,
);
const rows = () => [...document.querySelectorAll('.wy-row')];

describe('Nagrody', () => {
  it("heads a place with its money, lists the things, and shows whose it is", () => {
    show([
      line({ rule: { kind: 'place', from: 1, to: 1 }, items: [item({ id: 'm', name: null, money: { amount: 5000, currency: 'PLN' } }), item({ quantity: 5 }), item({ id: 'd', name: 'Dyplom' })], now: { kind: 'won', teams: [team('a')] } }),
      line({ rule: { kind: 'place', from: 3, to: 4 } }), line({ rule: { kind: 'place', from: 9, to: 16 } }),
    ]);
    expect(rows().map((r) => r.getAttribute('data-metal'))).toEqual(['gold', 'bronze', 'plain']);
    expect(plain(rows()[0].querySelector('.wy-words')?.textContent)).toBe('5000 zł5× Kufel, Dyplom');
    expect(screen.getByRole('link', { name: /Zwycięzca.*Drużyna a/ })).toHaveAttribute('href', '/liga/team/a');
    expect(plain(rows()[1].querySelector('.wy-mark')?.textContent)).toBe('3–4Miejsca 3–4');
    expect(rows()[1].querySelector('.wy-now')).toHaveTextContent('po finale');
  });

  it('says how many teams are still in, and links each', () => {
    const { unmount } = show([line({ rule: { kind: 'place', from: 1, to: 1 }, now: { kind: 'running', teams: ['a', 'b', 'c'].map(team), of: 8 } })]);
    expect(screen.getAllByRole('link')).toHaveLength(3);
    expect(rows()[0].querySelector('.wy-now')).toHaveTextContent('w grze: 3 z 8 drużyn');
    unmount();
    show([line({ rule: { kind: 'place', from: 1, to: 1 }, now: { kind: 'running', teams: [team('a')], of: 8 } })]);
    expect(rows()[0].querySelector('.wy-now')).toHaveTextContent('w grze została 1 drużyna');
  });

  it('gives a named prize its rule in words and its leaders, the first one marked', () => {
    show([
      line({ title: 'Najlepszy support', rule: { kind: 'statistic', metric: 'score', by: 'average', role: 'support' }, items: [item({ note: 'Pół litra' })],
        now: { kind: 'leaders', leaders: [
          { playerId: 'p', name: 'Ann', teamId: 't', avatarUrl: null, value: '61.2', first: true, to: { kind: 'player', team: 'druzyna', id: 'ann' } }, { playerId: 'q', name: 'Bob', teamId: null, avatarUrl: null, value: '60.0', first: false, to: null },
        ] } }),
      line({ title: 'Dla widza', rule: { kind: 'hand', how: 'Losowanie na streamie' }, now: { kind: 'name', name: 'widz' } }),
      line({ title: 'MVP finału', rule: { kind: 'final-mvp' }, items: [item({ name: null, money: { amount: 300, currency: 'PLN' } })] }),
    ]);
    const [support, viewer, mvp] = rows();
    expect(support.querySelector('small')).toHaveTextContent('Najwyższa średnia punktów fantasy wśród supportów');
    // What the organizer adds about the thing is a hint, not a line of its own.
    expect(support.textContent).not.toContain('Pół litra');
    expect([...support.querySelectorAll('.wy-leader')].map((x) => [x.tagName, x.hasAttribute('data-first')])).toEqual([['A', true], ['SPAN', false]]);
    expect(support.querySelector('a.wy-leader')).toHaveAttribute('href', '/liga/player/druzyna/ann');
    expect(viewer).toHaveTextContent('Losowanie na streamie');
    expect(viewer).toHaveTextContent('widz');
    // The name heads the line, so its money stands among the things.
    expect(plain(mvp.querySelector('.wy-words')?.textContent)).toBe('MVP finału300 złNajwięcej punktów fantasy w finale');
  });

  it('names a winner nobody knows the name of by their account', () => {
    show([line({ title: 'Rzeźnik', now: { kind: 'player', player: { id: '765', name: null, teamId: null, avatarUrl: null, to: null } } })]);
    expect(rows()[0].querySelector('.wy-now')).toHaveTextContent('Nieznany (ID: 765)');
  });

  it('shows a free-text row of the old platform with everything it says', () => {
    show([line({ title: 'Zwycięzca Fantasy', items: [item({ name: 'Karta Steam', note: 'Do wykorzystania w rok', written: true })] })]);
    expect(rows()[0]).toHaveTextContent('Zwycięzca FantasyKarta SteamDo wykorzystania w rokpo finale');
  });

  it("shows the organizer's graphic while there is no list, else that the prizes are to come", () => {
    const { unmount } = show([], 'https://img.test/nagrody.png');
    expect(screen.getByRole('img', { name: 'Nagrody' })).toHaveAttribute('src', 'https://img.test/nagrody.png');
    unmount();
    show([], null, 'en');
    expect(screen.getByText('The prizes will be announced soon.')).toBeInTheDocument();
  });

  it('has a sentence for every rule a prize can have, in every language', () => {
    for (const [locale, messages] of [['pl', pl], ['en', en]] as const) {
      const t = createTranslator({ locale, messages, namespace: 'prizesPage', onError: (e) => { throw e; } });
      expect(Object.keys(messages.prizesPage.statistic).sort()).toEqual(Object.keys(METRICS).sort());
      for (const metric of Object.keys(METRICS) as (keyof typeof METRICS)[]) {
        const [game, average] = (['game', 'average'] as const).map((by) => t(`statistic.${metric}`, { by }));
        expect(game).not.toBe(average);
        expect(`${game}${average}`).not.toMatch(/[{}]/);
      }
      expect(new Set(PRIZE_ROLES.map((role) => t('inRole', { how: 'X', role }))).size).toBe(PRIZE_ROLES.length);
    }
  });
});
