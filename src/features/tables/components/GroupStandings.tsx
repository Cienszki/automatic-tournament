// One group's or division's table. Beside the other groups it says the least: the matches played and
// the points. On the group's own page it has every number and who played whom. Beside level points
// stands why the teams are in this order (Ties.tsx).

import { useTranslations } from 'next-intl';
import type { GroupView, TablesView } from '../domain/view';
import { dash } from '../domain/chart';
import { hasResults, LitColumns, resultColumns } from './Crossbox';
import { StandingsTable, type Column } from './StandingsTable';
import { TiedPoints, Ties, type Tie } from './Ties';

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

/** Neustadtl's score, where it was one of the rules between teams level on points; null when it was nowhere. */
function neustadtlOf(group: GroupView): Map<string, number> | null {
  const scores = new Map<string, number>();
  for (const [team, note] of group.ties) {
    const value = note.rows.find((r) => r.teamId === team)?.values[note.rules.indexOf('neustadtl')];
    if (value !== null && value !== undefined) scores.set(team, value);
  }
  return scores.size ? scores : null;
}

export function GroupStandings({ view, group, full = false }: { view: TablesView; group: GroupView; full?: boolean }) {
  const t = useTranslations('tables');
  const ties = useTies(view, group);
  const draws = group.rows.some((r) => r.record.draws > 0);
  const neustadtl = full ? neustadtlOf(group) : null;
  const number = new Intl.NumberFormat(view.schedule.season.locale);
  const results = full && hasResults(view, group) ? resultColumns(view, group) : [];
  const more: Column<StandingRow>[] = [
    { key: 'record', head: t('record'), cell: ({ record: x }) => (draws ? `${x.wins}–${x.draws}–${x.losses}` : dash(x.wins, x.losses)) },
    { key: 'games', head: t('games'), show: 'wide', tone: 'muted', cell: (r) => dash(r.record.gamesWon, r.record.gamesLost) },
    ...(neustadtl ? [{ key: 'neustadtl', head: t('ties.neustadtl'), show: 'wide', tone: 'muted', cell: (r: StandingRow) => { const n = neustadtl.get(r.teamId); return n === undefined ? null : number.format(n); } } as const] : []),
  ];
  const columns: Column<StandingRow>[] = [
    ...results,
    { key: 'played', head: t('played'), cell: (r) => r.record.played },
    ...(full ? more : []),
    {
      key: 'points', head: t('points'), tone: 'strong',
      cell: (r) => { const tie = ties.of.get(r.teamId); return tie === undefined ? r.record.points : <TiedPoints tie={tie} team={r.teamId} label={t('tiedPoints', { n: r.record.points })}>{r.record.points}</TiedPoints>; },
    },
  ];
  return (
    <Ties ties={ties.list}>
      {results.length > 0 && <LitColumns count={results.length} before={2} scope=".st table" />}
      <StandingsTable view={view.schedule} label={group.name} rows={group.rows} columns={columns} lines={group.lines} marks={group.lines.length ? undefined : group.marks} />
    </Ties>
  );
}
