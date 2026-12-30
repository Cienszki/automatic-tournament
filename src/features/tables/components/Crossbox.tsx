// Who played whom in a group: a result from the row's side, or the day of the match to come. On a
// computer the results are columns of the group's own table (`resultColumns`), and the parts of the
// table stand apart across as they do down. A phone has no room for that: there they are a table of
// their own under it (`Crossbox`), which scrolls sideways with the first column kept. The row and the
// column under the pointer are lit by the style sheet alone.

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { isWalkover, matchPlace, type SeasonMatch } from '@/features/schedule';
import { MatchLink } from '@/features/schedule/view';
import { hrefOf } from '@/features/site';
import { formatDay } from '@/platform/format';
import { ScrollEdges } from '@/ui/scroll-edges';
import { TeamLogo } from '@/ui/TeamLogo';
import { score } from '../domain/chart';
import { meeting, type GroupView, type TablesView } from '../domain/view';
import { zonesOf } from '../domain/zones';
import { LiveScore } from './LiveScore';
import type { Column } from './StandingsTable';

type SeasonTeam = TablesView['schedule']['season']['teams'] extends ReadonlyMap<string, infer T> ? T : never;

/** The score from the row's side; a live one is the live endpoint's. */
function Result({ m, row }: { m: SeasonMatch; row: string }) {
  const own = m.a === row ? 0 : 1;
  const scores = [m.scoreA ?? 0, m.scoreB ?? 0];
  if (m.status !== 'live') return <>{score(scores[own], scores[1 - own])}</>;
  return <><LiveScore match={m.slug} side={own} score={scores[own]} />:<LiveScore match={m.slug} side={own ? 0 : 1} score={scores[1 - own]} /></>;
}

const toneOf = (m: SeasonMatch, row: string) => (m.status === 'live' ? 'live' : m.status !== 'done' || m.winnerId === null && !isWalkover(m) ? undefined : m.winnerId === row ? 'won' : 'lost');

interface CellProps { view: TablesView; group: GroupView; row: SeasonTeam; col: SeasonTeam; /** The first column of a part of the table. */ apart?: boolean }

function Cell({ view, group, row, col, apart }: CellProps) {
  const { season, base } = view.schedule;
  const m = row.id === col.id ? null : meeting(view, group.id, row.id, col.id);
  const edge = { className: 'xb-cell', 'data-apart': apart ? '' : undefined };
  if (!m) return <td {...edge} data-none={row.id === col.id ? '' : undefined} />;
  const scored = m.status === 'done' || m.status === 'live';
  return (
    <td {...edge} data-tone={toneOf(m, row.id)}>
      <MatchLink href={hrefOf(base, matchPlace(m))} className="xb-link">
        <span className="sr-only">{row.name} – {col.name}: </span>
        {scored ? <Result m={m} row={row.id} /> : m.at !== null && <span className="xb-day">{formatDay(m.at, 'short', season)}</span>}
      </MatchLink>
    </td>
  );
}

const Crest = ({ view, team }: { view: TablesView; team: SeasonTeam }) => (
  <Link href={hrefOf(view.schedule.base, { kind: 'team', id: team.slug })} prefetch={false} data-tip={team.name} data-tip-tap="" className="xb-crest"><TeamLogo team={team} /><span className="sr-only">{team.name}</span></Link>
);

const teamsOf = ({ schedule: { season } }: TablesView, group: GroupView) => group.rows.flatMap((r) => season.teams.get(r.teamId) ?? []);

/** Whether a group's teams all play each other (in a Swiss they do not) and their matches are known. */
export const hasResults = (view: TablesView, group: GroupView): boolean =>
  !view.shape.swiss && view.schedule.season.matches.some((m) => m.groupId === group.id && m.kind === 'regular' && m.status !== 'bye');

/** A column for each team of the group, in the table's own order. */
export function resultColumns(view: TablesView, group: GroupView): Column<{ teamId: string }>[] {
  const { season } = view.schedule;
  const starts = new Set(zonesOf(group.rows.length, group.lines).slice(1).map((z) => group.rows[z.from].teamId));
  return teamsOf(view, group).map((col) => {
    const key = `with-${col.id}`;
    const apart = starts.has(col.id);
    return {
      key, head: col.name, cell: () => null,
      whole: {
        head: <th key={key} scope="col" className="xb-col" data-apart={apart ? '' : undefined}><Crest view={view} team={col} /></th>,
        cell: (r) => { const row = season.teams.get(r.teamId); return row ? <Cell key={key} view={view} group={group} row={row} col={col} apart={apart} /> : <td key={key} className="xb-cell" />; },
      },
    };
  });
}

/** A column's crest is lit from a cell of that column; `before`: the columns that stand before the first result. */
export function LitColumns({ count, before, scope }: { count: number; before: number; scope: string }) {
  const at = Array.from({ length: count }, (_, i) => i + before + 1);
  return <style>{`${at.map((n) => `${scope}:has(.xb-cell:nth-child(${n}):hover) thead th:nth-child(${n})`).join(',')}{background:var(--site-wash)}`}</style>;
}

export function Crossbox({ view, group }: { view: TablesView; group: GroupView }) {
  const t = useTranslations('tables');
  const teams = teamsOf(view, group);
  return (
    <ScrollEdges className="xb-scroll">
      <LitColumns count={teams.length} before={1} scope=".xb" />
      <table className="xb" aria-label={t('crossbox')}>
        <thead><tr><td />{teams.map((x) => <th key={x.id} scope="col"><Crest view={view} team={x} /></th>)}</tr></thead>
        <tbody>
          {teams.map((row) => (
            <tr key={row.id}>
              <th scope="row"><Crest view={view} team={row} /></th>
              {teams.map((col) => <Cell key={col.id} view={view} group={group} row={row} col={col} />)}
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollEdges>
  );
}
