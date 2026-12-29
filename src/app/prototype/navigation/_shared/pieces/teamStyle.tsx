'use client';

// How a team plays (Drużyny's third column): which side it starts on and how often it picks first, how
// long and bloody its games are among all teams, and the heroes it picks, bans and is denied.

import React from 'react';
import { heroName } from '@/lib/stats-lab/heroes';
import type { TeamX } from '@/features/stats/domain/derive';
import { useSeason } from '../context';
import type { Team } from '../season/world';
import { t } from '../text';
import { HeroWide, Label } from './basics';
import { clockText } from './matches';
import { rosterRow } from './team';
import { pct, statsTeam } from './teamNumbers';
import { Tip, TipText } from './tip';

/** In how many of the team's drafts it had the first pick; a game without a draft is not counted. */
function firstPicks(x: TeamX): { n: number; of: number } {
  let n = 0, of = 0;
  for (const g of x.games) {
    const first = g.pb.filter((p) => p[1]).sort((a, b) => a[3] - b[3])[0];
    if (!first) continue;
    of++;
    if ((first[2] === 0 ? g.radiant : g.dire) === x.id) n++;
  }
  return { n, of };
}

/** A share of the games: two numbers over a bar cut by the band's slant. */
function Split({ n, of, a, b, tip }: { n: number; of: number; a: string; b: string; tip: string }) {
  const share = n / of;
  const side = (value: number, name: string, lit: boolean, end?: boolean) => (
    <span className={end ? 'text-right' : undefined}>
      <span className="block font-logik-extended-bold tabular-nums leading-none text-[22px]" style={{ color: lit ? 'var(--ink)' : 'var(--ink-muted)' }}>{pct(value)}</span>
      <span className="block text-[12px] mt-1" style={{ color: 'var(--ink-muted)' }}>{name}</span>
    </span>
  );
  return (
    <Tip tip={<TipText>{tip}</TipText>} className="block w-full">
      <span className="flex justify-between items-end mb-2">{side(share, a, share >= 0.5)}{side(1 - share, b, share <= 0.5, true)}</span>
      <span aria-hidden className="v9-split"><i style={{ width: `calc(${share * 100}% + 4px)` }} /><i /></span>
    </Tip>
  );
}

/** The team's average on the scale of all teams, the smallest at the left. */
function Scale({ value, all, text, name, ends, tip }: { value: number; all: number[]; text: string; name: string; ends: [string, string]; tip: React.ReactNode }) {
  const lo = Math.min(...all), hi = Math.max(...all);
  const at = (v: number) => (hi > lo ? 1 + ((v - lo) / (hi - lo)) * 98 : 50);
  return (
    <Tip tip={tip} className="block w-full">
      <span className="flex items-baseline justify-between"><span className="font-logik-extended-bold tabular-nums leading-none text-[22px]" style={{ color: 'var(--ink)' }}>{text}</span><span className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>{name}</span></span>
      <span aria-hidden className="v9-scale block mt-1.5">{all.map((v, i) => <i key={i} style={{ left: `${at(v)}%` }} />)}<i data-on="" style={{ left: `${at(value)}%` }} /></span>
      <span aria-hidden className="flex justify-between text-[11px] mt-0.5" style={{ color: 'var(--ink-muted)' }}><span>{ends[0]}</span><span>{ends[1]}</span></span>
    </Tip>
  );
}

const GAP = 8;
/** Three heroes with a number each, whole portraits in their own 16:9. */
export function HeroRow({ title, items, width, down }: { title?: string; items: { heroId: number; n: number; note?: string }[]; width: number; /** One under another, this many: a column of its own. */ down?: number }) {
  if (!items.length) return null;
  return (
    <div>
      {title && <p className="text-[12.5px] mb-1.5 whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>{title}</p>}
      <div className={down ? 'flex flex-col items-start' : 'flex'} style={{ gap: GAP }}>
        {Array.from({ length: down ?? 3 }, (_, i) => {
          const h = items[i];
          if (!h) return <span key={i} style={{ width }} />;
          return (
            <Tip key={h.heroId} className="relative block shrink-0" tip={<TipText title={heroName(h.heroId)}>{h.note}</TipText>}>
              <HeroWide heroId={h.heroId} width={width} className="block" />
              <span className="absolute bottom-0 right-0 pl-3.5 pr-2 py-0.5 font-bold text-[14px] bg-black/75 text-white tabular-nums" style={{ clipPath: 'polygon(8px 0, 100% 0, 100% 100%, 0 100%)' }}>{h.n}</span>
            </Tip>
          );
        })}
      </div>
    </div>
  );
}
/** The widest a portrait can be: a third of the column, unless `rows` of them would not fit the height. */
export const heroWidth = (width: number, room: number | null, rows: number): number => {
  const third = Math.floor((width - 2 * GAP) / 3);
  return room === null ? third : Math.max(70, Math.min(third, Math.floor((room / rows) * (16 / 9))));
};

export function TeamStyle({ team, room = null, width = 520 }: { team: Team; room?: number | null; width?: number }) {
  const season = useSeason();
  const x = statsTeam(season, team.id);
  if (!x || !x.games.length) return null;
  const games = x.games.length;
  const fp = firstPicks(x);
  const teams = season.model.teams.filter((y) => y.games.length);
  const { winDuration, lossDuration } = x.avg;
  const lengths = [winDuration ? t('teamPage.lengthWon', { time: clockText(Math.round(winDuration)) }) : null, lossDuration ? t('teamPage.lengthLost', { time: clockText(Math.round(lossDuration)) }) : null].filter(Boolean).join(', ');
  // Three columns, each under its own short name, so the names never fight the portraits for width.
  // As many heroes as the height holds, two to four.
  const third = heroWidth(width - 2 * GAP, null, 1);
  const tall = room === null ? null : room - 14 - 176 - 16 - 26;
  const down = tall === null ? 3 : Math.max(2, Math.min(4, Math.floor((tall + GAP) / (Math.min(third, 120) * (9 / 16) + GAP))));
  const hero = tall === null ? third : heroWidth(width - 2 * GAP, tall - (down - 1) * GAP, down);
  const rows = [
    { title: t('team.picks'), items: x.heroPicks.filter((h) => h.heroId > 0).map((h) => ({ heroId: h.heroId, n: h.games, note: t('teamPage.heroTip', { n: h.games, wr: pct(h.wins / Math.max(1, h.games)) }) })) },
    { title: t('team.bansAgainst'), items: x.bansAgainst.filter((h) => h.heroId > 0).map((b) => ({ heroId: b.heroId, n: b.count, note: t('teamPage.banTip', { n: b.count, all: games }) })) },
    { title: t('team.bansBy'), items: x.bansBy.filter((h) => h.heroId > 0).map((b) => ({ heroId: b.heroId, n: b.count, note: t('teamPage.banTip', { n: b.count, all: games }) })) },
  ];
  return (
    <section className="min-w-0">
      <Label color="var(--team)">{t('team.style')}</Label>
      <div key={team.id} className="grid gap-4 pt-1 v9-fadein" style={room === null ? undefined : { height: room - 14, alignContent: 'space-between' }}>
        <div className="grid grid-cols-2 gap-x-10 gap-y-5 min-h-[160px] content-start">
          <Split n={x.radiant.games} of={games} a="Radiant" b="Dire" tip={t('teamPage.radiantTip', { n: x.radiant.games, all: games })} />
          {fp.of > 0 ? <Split n={fp.n} of={fp.of} a={t('teamPage.firstPick')} b={t('teamPage.secondPick')} tip={t('teamPage.firstPickTip', { n: fp.n, all: fp.of })} /> : <span />}
          <Scale value={x.avg.duration} all={teams.map((y) => y.avg.duration)} text={clockText(Math.round(x.avg.duration))} name={t('team.length')} ends={[t('teamPage.shorter'), t('teamPage.longer')]} tip={<TipText>{t('teamPage.scaleTip')} {lengths && `${lengths[0].toUpperCase()}${lengths.slice(1)}.`}</TipText>} />
          <Scale value={x.avg.kills} all={teams.map((y) => y.avg.kills)} text={x.avg.kills.toFixed(1)} name={t('team.kills')} ends={[t('teamPage.fewer'), t('teamPage.more')]} tip={<TipText>{t('teamPage.scaleTip')} {t('teamPage.killsAvgTip', { them: x.avg.deaths.toFixed(1) })}</TipText>} />
        </div>
        <div className="flex justify-between">{rows.map((r) => <div key={r.title} style={{ width: hero }}><HeroRow {...r} width={hero} down={down} /></div>)}</div>
      </div>
    </section>
  );
}

/** A team that has not played yet: beside each player, what they play in public games. */
export function TeamPubs({ team, room = null, width = 520 }: { team: Team; room?: number | null; width?: number }) {
  const row = rosterRow(team, room);
  const players = team.players.filter((p) => !p.substitute).slice(0, 5);
  if (!players.some((p) => p.recentHeroes.length)) return <span />;
  const hero = heroWidth(width, row - 14, 1);
  return (
    <section className="min-w-0">
      <Label color="var(--team)">{t('player.recent')}</Label>
      <ul key={team.id} className="-mt-2 v9-fadein">
        {players.map((p) => (
          <li key={p.id} className="flex flex-col justify-center" style={{ height: row + 1, borderBottom: '1px solid var(--line)' }} aria-label={p.name}>
            <HeroRow items={p.recentHeroes.map(([heroId, n, wins]) => ({ heroId, n, note: t('teamPage.heroTip', { n, wr: pct(wins / Math.max(1, n)) }) }))} width={hero} />
          </li>
        ))}
      </ul>
    </section>
  );
}
