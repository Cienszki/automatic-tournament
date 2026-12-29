// "Kto z kim": every pair of a group, a result from the row's side or the day of the match to come.
// A pane too narrow for it scrolls sideways with the first column kept. The row and the column
// under the pointer are lit by the style sheet alone.

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { matchPlace, type SeasonMatch } from '@/features/schedule';
import { MatchLink } from '@/features/schedule/view';
import { hrefOf } from '@/features/site';
import { formatDay } from '@/platform/format';
import { TeamLogo } from '@/ui/TeamLogo';
import { dash } from '../domain/chart';
import { meeting, type GroupView, type TablesView } from '../domain/view';
import { LiveScore } from './LiveScore';

/** The score from the row's side; a live one is the live endpoint's. */
function Result({ m, row }: { m: SeasonMatch; row: string }) {
  const own = m.a === row ? 0 : 1;
  const scores = [m.scoreA ?? 0, m.scoreB ?? 0];
  if (m.status !== 'live') return <>{dash(scores[own], scores[1 - own])}</>;
  return <><LiveScore match={m.slug} side={own} score={scores[own]} />–<LiveScore match={m.slug} side={own ? 0 : 1} score={scores[1 - own]} /></>;
}

const toneOf = (m: SeasonMatch, row: string) => (m.status === 'live' ? 'live' : m.status !== 'done' || m.winnerId === null ? undefined : m.winnerId === row ? 'won' : 'lost');

export function Crossbox({ view, group }: { view: TablesView; group: GroupView }) {
  const t = useTranslations('tables');
  const { season, base } = view.schedule;
  const teams = group.rows.flatMap((r) => season.teams.get(r.teamId) ?? []);
  const crest = (team: (typeof teams)[number]) => (
    <Link href={hrefOf(base, { kind: 'team', id: team.slug })} prefetch={false} title={team.name} className="xb-crest"><TeamLogo name={team.name} src={team.logoUrl} fallbackClassName="st-initial" /><span className="sr-only">{team.name}</span></Link>
  );
  // A column's crest is lit from a cell of that column.
  const columns = teams.map((_, i) => `.xb:has(td:nth-child(${i + 2}):hover) thead th:nth-child(${i + 2})`).join(',');
  return (
    <div className="xb-scroll">
      <style>{`${columns}{background:var(--site-wash)}`}</style>
      <table className="xb" aria-label={t('crossbox')}>
        <thead><tr><td />{teams.map((x) => <th key={x.id} scope="col">{crest(x)}</th>)}</tr></thead>
        <tbody>
          {teams.map((row) => (
            <tr key={row.id}>
              <th scope="row">{crest(row)}</th>
              {teams.map((col) => {
                const m = row.id === col.id ? null : meeting(view, group.id, row.id, col.id);
                if (!m) return <td key={col.id} data-none={row.id === col.id ? '' : undefined} />;
                const scored = m.status === 'done' || m.status === 'live';
                return (
                  <td key={col.id} data-tone={toneOf(m, row.id)}>
                    <MatchLink href={hrefOf(base, matchPlace(m))} className="xb-link">
                      <span className="sr-only">{row.name} – {col.name}: </span>
                      {scored ? <Result m={m} row={row.id} /> : m.at !== null && <span className="xb-day">{formatDay(m.at, 'short', season)}</span>}
                    </MatchLink>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
