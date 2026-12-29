'use client';

// A match's games side by side, game 1 first: a column per game, the first team above, the second
// below, in the same order of roles, so a player is read across the games. A game that is on is a
// column like the others, in the live colour, with its clock and net worth lead. Where the columns
// do not fit (a phone, five games on a small laptop) the games' results stand in a row and one is open.

import { ArrowRightLeft, ExternalLink } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { GameX, Perf } from '@/features/stats/domain/derive';
import { heroName } from '@/lib/stats-lab/heroes';
import { cn } from '@/lib/utils';
import { useSeason } from '../context';
import { nickKey, type Standin } from '../fixtures/schedule';
import type { LiveGame } from '../fixtures/live';
import { PlaceLink } from '../nav';
import { HeroWide, LiveDot, PlayerAvatar, TeamCrest } from '../pieces/basics';
import { clockText, useLiveGame } from '../pieces/matches';
import { cutAt } from '../season/cut';
import type { SeasonMatch } from '../season/season';
import { ROLES } from '../season/world';
import { t } from '../text';

const GREY = 'color-mix(in srgb, var(--ink) 50%, transparent)';
const roleIndex = (p: Perf) => { const i = ROLES.indexOf(p.player?.role as (typeof ROLES)[number]); return i < 0 ? 9 : i; };
const k = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)));

interface Row { pid: string; name: string; heroId: number; kills: number; deaths: number; assists: number; tower: number; lastHits: number; damage: number; netWorth: number }
interface Side { teamId: string; radiant: boolean; kills: number; rows: Row[]; bans: number[] }
interface Board { key: string; n: number; a: Side; b: Side; winnerId: string | null; seconds: number; mvp: Perf | null; openDota: string | null; /** The game that is on: whose net worth is ahead, and by how much. */ live: { lead: number } | null }

const rowsOf = (game: GameX, teamId: string): Row[] => game.perfs.filter((p) => p.tid === teamId).sort((x, y) => roleIndex(x) - roleIndex(y))
  .map((p) => ({ pid: p.pid, name: p.player?.name ?? t('match.unknown'), heroId: p.heroId, kills: p.kills, deaths: p.deaths, assists: p.assists, tower: p.towerDamage, lastHits: p.lastHits, damage: p.heroDamage, netWorth: p.netWorth }));
function bansOf(game: GameX, teamId: string): number[] {
  const picked = new Set(game.perfs.map((p) => p.heroId));
  return game.pb.filter(([hero, pick, side]) => !pick && side === (game.radiant === teamId ? 0 : 1) && !picked.has(hero)).map(([hero]) => hero);
}

function boardOf(game: GameX, m: SeasonMatch, n: number): Board {
  const side = (id: string): Side => ({ teamId: id, radiant: game.radiant === id, kills: game.radiant === id ? game.radiantKills : game.direKills, rows: rowsOf(game, id), bans: bansOf(game, id) });
  return { key: game.id, n, a: side(m.a!), b: side(m.b!), winnerId: game.winnerId, seconds: game.duration, mvp: game.mvp?.player ? game.mvp : null, openDota: /^\d{8,}$/.test(game.id) ? game.id : null, live: null };
}

/** `total` handed out by the final numbers, whole ones, so the players' kills always add up to the team's. */
function share(finals: number[], total: number): number[] {
  const sum = finals.reduce((x, y) => x + y, 0) || 1;
  const exact = finals.map((x) => (x / sum) * total);
  const out = exact.map(Math.floor);
  const order = exact.map((x, i) => [x - out[i], i] as const).sort((x, y) => y[0] - x[0]);
  for (let left = total - out.reduce((x, y) => x + y, 0), i = 0; left > 0; left--, i++) out[order[i % order.length][1]]++;
  return out;
}

/** FIXTURE: the running game's draft and numbers. The database knows how it ended; its numbers are scaled to the clock, as its kills are (fixtures/live.ts). */
function useLiveBoard(m: SeasonMatch, live: LiveGame | null): Board | null {
  const season = useSeason();
  const number = live?.number ?? 0;
  const final = useMemo(() => {
    const g = season.world.matchById.get(m.id)?.games.find((x) => x.number === number);
    return g ? cutAt(season.world, g.end).model().games.filter((x) => x.matchId === m.id).sort((x, y) => x.start - y.start)[number - 1] ?? null : null;
  }, [season.world, m.id, number]);
  if (!live || !m.a || !m.b) return null;
  const done = final ? Math.min(1, live.clock / final.duration) : 0;
  const side = (id: string): Side => {
    const radiant = live.radiantId === id;
    const kills = radiant ? live.radiantKills : live.direKills;
    const deaths = radiant ? live.direKills : live.radiantKills;
    const rows = final ? rowsOf(final, id) : [];
    const ks = share(rows.map((r) => r.kills), kills);
    const ds = share(rows.map((r) => r.deaths), deaths);
    return {
      teamId: id, radiant, kills, bans: final ? bansOf(final, id) : [],
      rows: rows.map((r, i) => ({ ...r, kills: ks[i], deaths: ds[i], assists: Math.floor(r.assists * done), tower: r.tower * done ** 2, lastHits: Math.floor(r.lastHits * done), damage: r.damage * done ** 1.3, netWorth: 600 + (r.netWorth - 600) * done })),
    };
  };
  return { key: 'live', n: number, a: side(m.a), b: side(m.b), winnerId: null, seconds: live.clock, mvp: null, openDota: null, live: { lead: live.radiantId === m.a ? live.goldLead : -live.goldLead } };
}

const killInk = (g: Board, s: Side) => (g.live ? 'var(--ink-title)' : g.winnerId === s.teamId ? 'var(--mark)' : GREY);

function PlayerRow({ r, side, n, standins }: { r: Row; side: Side; n: number; standins: readonly Standin[] }) {
  const season = useSeason();
  const player = season.world.playerById.get(r.pid);
  const standin = standins.find((x) => x.teamId === side.teamId && nickKey(x.name) === nickKey(r.name) && (!x.games.length || x.games.includes(n)));
  const instead = standin?.replaced ? t('match.replaces', { name: standin.replaced }) : null;
  return (
    <li className="mx-row">
      <HeroWide heroId={r.heroId} width="100%" className="mx-hero" />
      <span className="mx-who" title={instead ?? undefined}>
        <span className="mx-nick">
          {player ? <PlaceLink to={player.place}>{r.name}</PlaceLink> : <span>{r.name}</span>}
          {instead && <ArrowRightLeft className="mx-swap" aria-hidden />}
        </span>
        <span className="mx-sub">{instead ? <span style={{ color: 'var(--ink-heading)' }}>{instead}</span> : r.heroId > 0 ? heroName(r.heroId) : ''}</span>
      </span>
      <span className="mx-kda">{r.kills}/{r.deaths}/{r.assists}</span>
      <span className="mx-num mx-wide">{r.lastHits}</span>
      <span className="mx-num mx-wide">{k(r.damage)}</span>
      <span className="mx-num mx-tower">{k(r.tower)}</span>
      <span className="mx-num">{k(r.netWorth)}</span>
    </li>
  );
}

function TeamHalf({ g, side, standins }: { g: Board; side: Side; standins: readonly Standin[] }) {
  const season = useSeason();
  const team = season.team(side.teamId);
  const won = !g.live && g.winnerId === side.teamId;
  return (
    <div className="mx-half">
      <div className="mx-heads" aria-hidden>
        <span /><span />
        <span>K/D/A</span><span className="mx-wide">{t('match.lastHits')}</span><span className="mx-wide">{t('match.heroDamage')}</span><span className="mx-tower">{t('match.towerDamage')}</span><span>{t('match.netWorth')}</span>
      </div>
      <div className="mx-band" data-won={won ? '' : undefined}>
        <TeamCrest team={team} size={22} />
        <span className="mx-team">{team?.name}</span>
        <span className="mx-faction">{side.radiant ? 'Radiant' : 'Dire'}</span>
        {side.bans.length > 0 && (
          <span className="mx-bans">
            <span className="mx-bans-word">{t('match.bans')}</span>
            {side.bans.map((h, i) => <span key={`${h}-${i}`} className="mx-ban" title={heroName(h)}><HeroWide heroId={h} width={24} /></span>)}
          </span>
        )}
      </div>
      <ul className="mx-five">{side.rows.map((r) => <PlayerRow key={r.pid} r={r} side={side} n={g.n} standins={standins} />)}</ul>
    </div>
  );
}

function GameColumn({ g, on, standins }: { g: Board; on: boolean; standins: readonly Standin[] }) {
  const season = useSeason();
  const lead = g.live?.lead ?? 0;
  const ahead = lead === 0 ? null : season.team(lead > 0 ? g.a.teamId : g.b.teamId);
  return (
    <section className={cn('mx-game', g.live && 'mx-live')} data-on={on ? '' : undefined} aria-label={t('match.game', { n: g.n })}>
      <header className="mx-ghead">
        <span className="min-w-0">
          <span className="mx-gname">{g.live && <LiveDot />}{t('match.game', { n: g.n })}</span>
          <span className="mx-gsub">
            <span className={cn('tabular-nums', g.live && 'mx-clock')}>{clockText(g.seconds)}</span>
            {g.openDota && <a href={`https://www.opendota.com/matches/${g.openDota}`} target="_blank" rel="noopener noreferrer">OpenDota<ExternalLink aria-hidden /></a>}
          </span>
        </span>
        <span className="mx-kills">
          <span style={{ color: killInk(g, g.a) }}>{g.a.kills}</span><span className="mx-colon">:</span><span style={{ color: killInk(g, g.b) }}>{g.b.kills}</span>
          <span className="mx-kills-word">{t('match.kills')}</span>
        </span>
        {g.mvp?.player ? (
          <span className="mx-mvp">
            <span className="min-w-0"><span className="mx-mvp-name">{g.mvp.player.name}</span><span className="mx-mvp-word">MVP</span></span>
            <PlayerAvatar player={{ name: g.mvp.player.name, avatar: g.mvp.player.avatar }} size={34} />
          </span>
        ) : g.live && ahead && Math.abs(lead) > 400 ? (
          <span className="mx-mvp">
            <span className="min-w-0"><span className="mx-mvp-name tabular-nums">{t('match.ahead', { n: (Math.abs(lead) / 1000).toFixed(1) })}</span><span className="mx-mvp-word">{ahead.name}</span></span>
            <TeamCrest team={ahead} size={30} />
          </span>
        ) : <span />}
      </header>
      {g.live && <div className="mx-gold" aria-hidden><span style={{ width: `${Math.max(6, Math.min(94, 50 + lead / 400))}%` }} /></div>}
      <div className="mx-halves"><TeamHalf g={g} side={g.a} standins={standins} /><TeamHalf g={g} side={g.b} standins={standins} /></div>
    </section>
  );
}

/** The boards of a match, in the order the games were played; the running one last. */
export function useBoards(m: SeasonMatch): Board[] {
  const season = useSeason();
  const live = useLiveGame(m);
  const running = useLiveBoard(m, live);
  const games = m.games.length && season.hasStats && m.a && m.b ? season.model.games.filter((g) => g.matchId === m.id).sort((x, y) => x.start - y.start) : [];
  const boards = games.map((g, i) => boardOf(g, m, i + 1));
  return running ? [...boards, running] : boards;
}

export function MatchGames({ boards, standins }: { boards: Board[]; standins: readonly Standin[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const live = boards.findIndex((g) => g.live);
  const on = Math.min(open ?? (live >= 0 ? live : 0), boards.length - 1);
  return (
    <div className="mx-series" data-n={boards.length} style={{ '--n': boards.length } as React.CSSProperties}>
      {boards.length > 1 && (
        <div className="mx-tabs" role="tablist">
          {boards.map((g, i) => (
            <button key={g.key} type="button" role="tab" aria-selected={i === on} onClick={() => setOpen(i)} className="mx-tab">
              <span className="mx-tab-name">{g.live && <LiveDot />}{t('match.game', { n: g.n })}</span>
              <span className="mx-tab-kills"><span style={{ color: killInk(g, g.a) }}>{g.a.kills}</span><span className="mx-colon">:</span><span style={{ color: killInk(g, g.b) }}>{g.b.kills}</span></span>
            </button>
          ))}
        </div>
      )}
      <div className="mx-games">{boards.map((g, i) => <GameColumn key={g.key} g={g} on={i === on} standins={standins} />)}</div>
    </div>
  );
}
