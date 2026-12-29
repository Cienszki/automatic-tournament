'use client';

// A match without games to show yet (or at all: a walkover). The two line-ups face each other by
// role; under them the teams' earlier meetings and what each has played lately. While a team is not
// known: the match it comes from with both candidates, or the table it will come from.

import { ArrowRightLeft } from 'lucide-react';
import React from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../context';
import { nickKey, reservesOf, type Standin } from '../fixtures/schedule';
import { mmrOf } from '../fixtures/teams';
import { PlaceLink } from '../nav';
import { HeroWide, Label, PlayerAvatar, TeamCrest } from '../pieces/basics';
import { useSideName } from '../pieces/matches';
import { matchContext } from '../season/rounds';
import type { Season, SeasonMatch } from '../season/season';
import { words } from '../season/time';
import { ROLES, type Player, type Team } from '../season/world';
import { t } from '../text';

const GREY = 'color-mix(in srgb, var(--ink) 50%, transparent)';
const five = (team: Team): Player[] => {
  const list = team.players.filter((p) => !p.substitute);
  const at = (p: Player) => { const i = p.role ? ROLES.indexOf(p.role) : -1; return i < 0 ? 9 : i; };
  return [...list].sort((a, b) => at(a) - at(b)).slice(0, 5);
};

/** One person of a line-up; `left`: the first team's, drawn towards the middle. */
function Person({ p, standins, left, role }: { p: Player; standins: readonly Standin[]; left?: boolean; role?: boolean }) {
  const season = useSeason();
  const s = standins.find((x) => x.replaced && nickKey(x.replaced) === nickKey(p.name));
  const whole = s && !s.games.length ? s : null;
  const shown = whole ? whole.player : p;
  const name = whole ? whole.name : p.name;
  const own = mmrOf(season.world, p);
  const withMmr = (text: string, n: number | null) => (n ? `${text}, ${t('common.mmr', { n })}` : text);
  const note = whole ? withMmr(t('match.replaces', { name: p.name }), whole.replacedMmr ?? own) : s ? withMmr(t('match.inGames', { games: t('match.games', { n: s.games.length, list: s.games.join(', ') }), name: s.name }), s.mmr) : null;
  const mmr = whole ? whole.mmr : own;
  const heroes = (shown && season.hasStats ? season.model.playerById.get(shown.id)?.heroes : null) ?? [];
  const facts = [role ? p.role : null, mmr ? t('common.mmr', { n: mmr }) : null].filter(Boolean).join(' · ');
  const inner = (
    <>
      <PlayerAvatar player={{ name, avatar: whole ? whole.avatar : p.avatar }} size={44} className="mx-face" />
      <span className="mx-person-text">
        <span className="mx-person-name">{name}</span>
        {(note || facts) && <span className="mx-person-sub">{facts && <span>{facts}</span>}{note && <span className="mx-person-note"><ArrowRightLeft aria-hidden />{note}</span>}</span>}
      </span>
      <span className="mx-person-heroes">{heroes.slice(0, 3).map((h) => <HeroWide key={h.heroId} heroId={h.heroId} width={52} />)}</span>
    </>
  );
  const cls = cn('mx-person', left && 'mx-person-left');
  return shown ? <PlaceLink to={shown.place} className={cls}>{inner}</PlaceLink> : <span className={cls}>{inner}</span>;
}

function Reserves({ team, standins, left }: { team: Team; standins: readonly Standin[]; left?: boolean }) {
  const list = reservesOf(team).filter((r) => !standins.some((s) => nickKey(s.name) === nickKey(r.name)));
  return (
    <span className={cn('mx-reserves', left && 'mx-reserves-left')}>
      {list.map(({ name, player }) => {
        const inner = <><PlayerAvatar player={{ name, avatar: player?.avatar ?? null }} size={22} />{name}</>;
        return player ? <PlaceLink key={name} to={player.place} className="mx-reserve">{inner}</PlaceLink> : <span key={name} className="mx-reserve">{inner}</span>;
      })}
      {!list.length && <span aria-hidden>–</span>}
    </span>
  );
}

/** Both line-ups, a role a row, its name once between the two. */
function Lineups({ a, b, standins }: { a: Team; b: Team; standins: readonly Standin[] }) {
  const left = five(a);
  const right = five(b);
  const mine = (x: Team) => standins.filter((s) => s.teamId === x.id);
  const rows = Math.max(left.length, right.length);
  const reserves = [a, b].some((x) => reservesOf(x).length > 0);
  return (
    <div className="mx-lineups">
      {Array.from({ length: rows }, (_, i) => {
        const same = !left[i]?.role || !right[i]?.role || left[i].role === right[i].role;
        return (
          <div key={i} className="mx-versus">
            {left[i] ? <Person p={left[i]} standins={mine(a)} left role={!same} /> : <span />}
            <span className="mx-role">{same ? left[i]?.role ?? right[i]?.role : null}</span>
            {right[i] ? <Person p={right[i]} standins={mine(b)} role={!same} /> : <span />}
          </div>
        );
      })}
      {reserves && <div className="mx-versus mx-versus-reserves"><Reserves team={a} standins={mine(a)} left /><span className="mx-role">{t('match.reserves')}</span><Reserves team={b} standins={mine(b)} /></div>}
    </div>
  );
}

// -- What was played before ------------------------------------------------------------------------

/** Finished before this match began, newest first; a replayed match counts nowhere. */
const before = (season: Season, m: SeasonMatch, list: SeasonMatch[]) =>
  list.filter((x) => x.id !== m.id && x.status === 'done' && x.scoreA !== null && !season.world.replaced.has(x.id) && (m.status !== 'done' || x.end <= m.start)).sort((x, y) => y.end - x.end);

/** One result as a line, the score from `us`' side. */
function Result({ x, us, meeting }: { x: SeasonMatch; us: string; meeting?: boolean }) {
  const season = useSeason();
  const home = x.a === us;
  const [mine, theirs] = home ? [x.scoreA, x.scoreB] : [x.scoreB, x.scoreA];
  const other = season.opponent(x, us);
  const r = season.resultFor(x, us);
  const w = x.at === null ? null : words(x.at, season.zone);
  const ink = r === 'W' ? 'var(--mark)' : r === 'L' ? GREY : 'var(--ink)';
  const where = [w?.date, matchContext(season, x), x.forfeit ? t('common.walkover').toLowerCase() : null].filter(Boolean).join(' · ');
  return (
    <li>
      <PlaceLink to={x.place} className={cn('mx-res', meeting && 'mx-res-met')}>
        {meeting ? (
          <><TeamCrest team={season.team(us)} size={24} /><span className="mx-res-score"><span style={{ color: ink }}>{mine}</span><span className="mx-colon">:</span><span style={{ color: r === 'L' ? 'var(--mark)' : r === 'W' ? GREY : 'var(--ink)' }}>{theirs}</span></span><TeamCrest team={other} size={24} /></>
        ) : (
          <><span className="mx-res-score" style={{ color: ink }}>{mine}:{theirs}</span><TeamCrest team={other} size={24} /><span className="mx-res-name">{other?.name}</span></>
        )}
        <span className="mx-res-when">{where}</span>
      </PlaceLink>
    </li>
  );
}

/** The teams' last results, and between them the matches they played against each other. */
export function History({ m }: { m: SeasonMatch }) {
  const season = useSeason();
  const a = season.team(m.a);
  const b = season.team(m.b);
  const recent = (x: Team | null) => (x ? before(season, m, season.matchesOf(x.id)).slice(0, 5) : []);
  const met = a && b ? before(season, m, season.h2h(a.id, b.id)).slice(0, 5) : [];
  const [ra, rb] = [recent(a), recent(b)];
  if (!ra.length && !rb.length) return null;
  const list = (team: Team, rows: SeasonMatch[]) => (
    <div className="mx-past-col"><Label>{t('match.recent')}</Label>{rows.length ? <ul>{rows.map((x) => <Result key={x.id} x={x} us={team.id} />)}</ul> : <p className="mx-none">–</p>}</div>
  );
  return (
    <div className="mx-past" data-met={met.length ? '' : undefined}>
      {a && list(a, ra)}
      {met.length > 0 && <div className="mx-past-col mx-past-met"><Label>{t('match.met')}</Label><ul>{met.map((x) => <Result key={x.id} x={x} us={a!.id} meeting />)}</ul></div>}
      {b && list(b, rb)}
    </div>
  );
}

// -- A team that is not known yet ------------------------------------------------------------------

/** The match a team will come from: its two teams with their line-ups, and when it is played. */
function Candidates({ from }: { from: SeasonMatch }) {
  const season = useSeason();
  const sides = [useSideName(from, 'a'), useSideName(from, 'b')];
  const w = from.at === null ? null : words(from.at, season.zone);
  return (
    <div className="mx-cand">
      <Label>{[matchContext(season, from), w ? `${w.weekday} ${w.date}, ${w.time}` : null].filter(Boolean).join(' · ')}</Label>
      <PlaceLink to={from.place} className="mx-cand-pair">
        {sides.map(({ team, text }, i) => (
          <span key={i} className="mx-cand-team">
            <span className="mx-cand-head">
              <TeamCrest team={team} size={52} />
              <span className="mx-cand-name font-logik-extended-bold" style={{ color: team ? 'var(--ink-title)' : 'var(--ink-muted)' }}>{text}</span>
              {from.scoreA !== null && <span className="mx-cand-score font-logik-extended-bold tabular-nums">{i ? from.scoreB : from.scoreA}</span>}
            </span>
            {team && <span className="mx-cand-five">{five(team).map((p) => {
              const hero = season.hasStats ? season.model.playerById.get(p.id)?.heroes[0] : null;
              return <span key={p.id}><PlayerAvatar player={p} size={44} /><span className="mx-cand-nick">{p.name}</span>{hero && <HeroWide heroId={hero.heroId} width={60} />}</span>;
            })}</span>}
          </span>
        ))}
      </PlaceLink>
    </div>
  );
}

function Roster({ m, team, standins }: { m: SeasonMatch; team: Team; standins: readonly Standin[] }) {
  const season = useSeason();
  const recent = before(season, m, season.matchesOf(team.id)).slice(0, 4);
  return (
    <div className="mx-cand">
      <Label>{team.name}</Label>
      <div className="mx-roster">{five(team).map((p) => <Person key={p.id} p={p} standins={standins} role />)}</div>
      {recent.length > 0 && <div className="mx-past-col mt-4"><Label>{t('match.recent')}</Label><ul>{recent.map((x) => <Result key={x.id} x={x} us={team.id} />)}</ul></div>}
    </div>
  );
}

/** The tables the teams will come from, as they stand now. */
function TableNow() {
  const season = useSeason();
  const tables = season.tables.filter((x) => x.rows.length);
  if (!tables.length) return <p className="mx-unknown">{t('match.teamsUnknown')}</p>;
  return (
    <div className="mx-table" data-one={tables.length === 1 ? '' : undefined} style={{ '--t': tables.length } as React.CSSProperties}>
      {tables.map((x) => (
        <div key={x.group.id} className="min-w-0">
          <Label>{tables.length === 1 ? t('match.tableNow') : x.group.name}</Label>
          <ol style={{ '--rows': Math.ceil(x.rows.length / 2) } as React.CSSProperties}>
            {x.rows.map((r) => (
              <li key={r.team.id}><PlaceLink to={r.team.place} className="mx-table-row">
                <span className="mx-table-place">{r.place}</span><TeamCrest team={r.team} size={30} /><span className="mx-res-name">{r.team.name}</span>
                <span className="mx-res-score">{r.draws ? `${r.wins}–${r.draws}–${r.losses}` : `${r.wins}–${r.losses}`}</span>
              </PlaceLink></li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

function Unknown({ m, standins }: { m: SeasonMatch; standins: readonly Standin[] }) {
  const season = useSeason();
  const side = (s: 'a' | 'b') => {
    const team = season.team(m[s]);
    const feeder = s === 'a' ? m.feederA : m.feederB;
    const from = feeder ? season.match(feeder.matchId) : null;
    return team ? <Roster key={s} m={m} team={team} standins={standins.filter((x) => x.teamId === team.id)} /> : from ? <Candidates key={s} from={from} /> : null;
  };
  const sides = [side('a'), side('b')];
  return sides.some(Boolean) ? <div className="mx-sides">{sides}</div> : <TableNow />;
}

export function MatchBefore({ m, standins }: { m: SeasonMatch; standins: readonly Standin[] }) {
  const season = useSeason();
  const a = season.team(m.a);
  const b = season.team(m.b);
  return a && b ? <><Lineups a={a} b={b} standins={standins} /><History m={m} /></> : <Unknown m={m} standins={standins} />;
}
