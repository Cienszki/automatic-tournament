// One group's or division's table: matches, series, game difference, games and points, with the
// organizer's marks and lines, and beside level points why the teams stand in this order.

import { useTranslations } from 'next-intl';
import type { GroupView, TablesView } from '../domain/view';
import { dash } from '../domain/chart';
import { StandingsTable, type Column } from './StandingsTable';
import { TiedPoints, Ties, type Tie } from './Ties';
import { signed } from './words';

type StandingRow = GroupView['rows'][number];

/** The notes of a group's level teams, each once, and which one a team's points open. */
function useTies(view: TablesView, group: GroupView): { list: Tie[]; of: Map<string, number> } {
  const t = useTranslations('tables');
  const { season } = view.schedule;
  const number = new Intl.NumberFormat(season.locale);
  const notes = [...new Set(group.ties.values())];
  const list = notes.map((note): Tie => ({
    rules: note.rules.map((rule) => t(`ties.${rule}`)),
    rows: note.rows.map((r) => {
      const team = season.teams.get(r.teamId);
      return { id: r.teamId, name: team?.name ?? '?', tag: team?.tag ?? null, logoUrl: team?.logoUrl ?? null, by: r.by, values: r.values.map((v, k) => (v === null ? '' : number.format(note.rules[k] === 'lower_mmr' ? Math.round(v) : v))) };
    }),
  }));
  return { list, of: new Map([...group.ties].map(([team, note]) => [team, notes.indexOf(note)])) };
}

export function GroupStandings({ view, group }: { view: TablesView; group: GroupView }) {
  const t = useTranslations('tables');
  const draws = group.rows.some((r) => r.record.draws > 0);
  const ties = useTies(view, group);
  const columns: Column<StandingRow>[] = [
    { key: 'played', head: t('played'), cell: (r) => r.record.played },
    { key: 'record', head: t('record'), cell: ({ record: x }) => (draws ? `${x.wins}–${x.draws}–${x.losses}` : dash(x.wins, x.losses)) },
    { key: 'difference', head: t('difference'), show: 'medium', tone: 'muted', cell: (r) => signed(r.record.gamesWon - r.record.gamesLost) },
    { key: 'games', head: t('games'), show: 'wide', tone: 'muted', cell: (r) => dash(r.record.gamesWon, r.record.gamesLost) },
    {
      key: 'points', head: t('points'), tone: 'strong',
      cell: (r) => { const tie = ties.of.get(r.teamId); return tie === undefined ? r.record.points : <TiedPoints tie={tie} team={r.teamId} label={t('tiedPoints', { n: r.record.points })}>{r.record.points}</TiedPoints>; },
    },
  ];
  return <Ties ties={ties.list}><StandingsTable view={view.schedule} label={group.name} rows={group.rows} columns={columns} lines={group.lines} marks={group.marks} /></Ties>;
}
