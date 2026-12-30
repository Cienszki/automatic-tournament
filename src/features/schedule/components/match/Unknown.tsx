// A match one of whose teams is not known yet: the known team's line-up beside the match the other
// will come from, with both candidates and their line-ups; or the table both will come from.

import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { hrefOf } from '@/features/site';
import type { GroupStandings } from '@/features/stats';
import { matchPlace } from '../../domain/match-place';
import type { MatchWindow } from '../../domain/match-window';
import { SIDES, type SeasonMatch, type Side } from '../../domain/season';
import { matchContext, momentWords, sideWords } from '../../domain/words';
import { MatchLink } from '../schedule/MatchLink';
import { Recent } from './History';
import { five, Person, PersonHeroes } from './Lineups';
import { Crest, Heading, ToPlace } from './parts';
import { Face } from './pictures';

function Candidate({ w, from, side }: { w: MatchWindow; from: SeasonMatch; side: Side }) {
  const t = useTranslations('schedule');
  const r = useTranslations('rounds');
  const { team, text } = sideWords({ t, r }, w.view.season, from, side, true);
  const score = side === 'a' ? from.scoreA : from.scoreB;
  return (
    <span className="mx-cand-team">
      <span className="mx-cand-head">
        <Crest team={team} className="mx-cand-crest" />
        <span className="mx-cand-name font-logik-extended-bold" data-open={team ? undefined : ''}>{text}</span>
        {score !== null && <span className="mx-cand-score font-logik-extended-bold tabular-nums">{score}</span>}
      </span>
      {team && (
        <span className="mx-cand-five">
          {five(w.detail.rosters[team.id] ?? []).map((p) => <span key={p.nickname}><Face name={p.nickname} src={p.avatarUrl} /><span className="mx-cand-nick">{p.nickname}</span><PersonHeroes ids={w.heroesOf(p.steamId64).slice(0, 1)} /></span>)}
        </span>
      )}
    </span>
  );
}

/** The match a team will come from: its two teams, when it is played and the way to it. */
function Candidates({ w, from }: { w: MatchWindow; from: SeasonMatch }) {
  const t = useTranslations('schedule');
  const r = useTranslations('rounds');
  const { season, steps, base } = w.view;
  // A free round nobody has yet: one team goes through it, so one place says it all.
  const sides = from.status === 'bye' && !from.a && !from.b ? SIDES.slice(0, 1) : SIDES;
  return (
    <div className="mx-cand">
      <Heading>{[matchContext({ t, r }, season, from, steps), from.at === null ? null : momentWords(from.at, season)].filter(Boolean).join(' · ')}</Heading>
      <MatchLink href={hrefOf(base, matchPlace(from))} className="mx-cand-pair">{sides.map((s) => <Candidate key={s} w={w} from={from} side={s} />)}</MatchLink>
    </div>
  );
}

function Known({ w, team }: { w: MatchWindow; team: string }) {
  return (
    <div className="mx-cand">
      <Heading>{w.view.season.teams.get(team)?.name}</Heading>
      <div className="mx-roster">{five(w.detail.rosters[team] ?? []).map((p) => <Person key={p.nickname} w={w} team={team} p={p} role />)}</div>
      <Recent w={w} team={team} most={4} />
    </div>
  );
}

function Table({ w: { view }, table, only }: { w: MatchWindow; table: GroupStandings; only: boolean }) {
  const t = useTranslations('match');
  const { rows } = table.standings;
  return (
    <div>
      <Heading>{only ? t('tableNow') : table.groupName}</Heading>
      <ol style={{ '--rows': Math.ceil(rows.length / 2) } as CSSProperties}>
        {rows.map((row) => ({ row, team: view.season.teams.get(row.teamId) })).map(({ row, team }) => (
          <li key={row.teamId}>
            <ToPlace view={view} to={team ? { kind: 'team', id: team.slug } : null} className="mx-table-row">
              <span className="mx-table-place">{row.place}</span><Crest team={team} className="mx-table-crest" />
              <span className="mx-res-name">{row.teamName}</span>
              <span className="mx-res-score">{[row.record.wins, ...(row.record.draws ? [row.record.draws] : []), row.record.losses].join('–')}</span>
            </ToPlace>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The tables the teams will come from, as they stand now. */
function TableNow({ w }: { w: MatchWindow }) {
  const t = useTranslations('match');
  const tables = w.tables.filter((x) => x.standings.rows.length);
  if (!tables.length) return <p className="mx-unknown">{t('teamsUnknown')}</p>;
  return (
    <div className="mx-table" data-one={tables.length === 1 ? '' : undefined} style={{ '--t': tables.length } as CSSProperties}>
      {tables.map((x) => <Table key={x.groupId} w={w} table={x} only={tables.length === 1} />)}
    </div>
  );
}

export function Unknown({ w }: { w: MatchWindow }) {
  const { m, view: { season } } = w;
  const sides = SIDES.flatMap((s) => {
    const team = m[s];
    const from = season.byId.get(m.feeders[s]?.matchId ?? '');
    return team ? [<Known key={s} w={w} team={team} />] : from ? [<Candidates key={s} w={w} from={from} />] : [];
  });
  // Nobody known on either side: four names do not need the whole window (sheet.css).
  const bare = SIDES.every((s) => { const from = season.byId.get(m.feeders[s]?.matchId ?? ''); return !m[s] && from && !from.a && !from.b; });
  return sides.length ? <div className="mx-sides" data-bare={bare ? '' : undefined}>{sides}</div> : <TableNow w={w} />;
}
