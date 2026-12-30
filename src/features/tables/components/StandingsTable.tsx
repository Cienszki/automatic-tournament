// A standings table: the place, the crest and the whole name, the numbers that decide the order. The
// teams that share what waits for them stand in a part of their own under its name ("Ćwierćfinały",
// "Odpadają"). The rows fill a computer's window (tables.css). A row opens its team; the visitor's own
// row is lit in the browser (OwnRows.tsx).

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { ReactElement, ReactNode } from 'react';
import { columnName, type CutLine, type PlaceMark } from '@/features/formats';
import type { ScheduleView } from '@/features/schedule';
import { TeamName } from '@/features/schedule/view';
import { hrefOf } from '@/features/site';
import { TeamLogo } from '@/ui/TeamLogo';
import { zonesOf } from '../domain/zones';

/**
 * A column. `show`: always, or only in a wide table. `whole`: the column draws its own cells, the
 * head's too (a result in a group's table).
 */
export interface Column<R> { key: string; head: string; /** What the head means, on hover and on a tap. */ tip?: string; cell: (row: R) => ReactNode; show?: 'wide'; tone?: 'strong' | 'muted'; whole?: { head: ReactElement; cell: (row: R) => ReactElement } }

interface Row { teamId: string; place: number }

const Mark = ({ mark }: { mark: PlaceMark | null | undefined }) =>
  (mark ? <span aria-hidden className="st-mark" data-first={mark.first ? '' : undefined} data-last={mark.last ? '' : undefined} style={{ background: mark.color }} /> : null);

/** What waits for the teams under it: "Awans do playoffów", "Ćwierćfinały", "LAN". */
export function ZoneRow({ line, span }: { line: CutLine | null; span: number }) {
  const t = useTranslations('tables');
  const r = useTranslations('rounds');
  const words = !line || line.kind === 'stay' ? null : line.kind === 'round' ? columnName(r, line.round) : t(`lines.${line.kind}`);
  return <tr className="st-zone" data-tone={line?.tone ?? 'out'} data-on={line && (line.tone === 'in' || line.kind === 'round') ? '' : undefined}>{words ? <th scope="rowgroup" colSpan={span}><div><span>{words}</span></div></th> : <td colSpan={span}><div /></td>}</tr>;
}

export function TableHead<R>({ columns }: { columns: readonly Pick<Column<R>, 'key' | 'head' | 'tip' | 'show' | 'whole'>[] }) {
  const t = useTranslations('tables');
  return (
    <thead>
      <tr>
        <th scope="col"><span className="sr-only">{t('place')}</span></th>
        <th scope="col" className="st-team"><span className="sr-only">{t('team')}</span></th>
        {columns.map((c) => c.whole?.head ?? <th key={c.key} scope="col" data-show={c.show}>{c.tip ? <button type="button" className="st-tip" data-tip={c.tip}>{c.head}</button> : c.head}</th>)}
      </tr>
    </thead>
  );
}

interface Props<R> {
  view: ScheduleView;
  label: string;
  rows: readonly R[];
  columns: readonly Column<R>[];
  lines: readonly CutLine[];
  marks?: readonly (PlaceMark | null)[];
}

export function StandingsTable<R extends Row>({ view, label, rows, columns, lines, marks }: Props<R>) {
  const { season, theme, base } = view;
  const marked = marks?.some(Boolean) ? '' : undefined;
  return (
    <div className="st">
      <table aria-label={label}>
        <TableHead columns={columns} />
        {zonesOf(rows.length, lines).map((zone, _, zones) => (
          <tbody key={zone.from} data-tone={zone.line?.tone}>
            {(zones.length > 1 || zone.line) && <ZoneRow line={zone.line} span={2 + columns.length} />}
            {rows.slice(zone.from, zone.to).map((row, i, part) => {
              const team = season.teams.get(row.teamId);
              return (
                <tr key={row.teamId} className="st-row" data-team={row.teamId}>
                  {/* A place shared with the row above is not repeated. */}
                  <td className="st-place" data-marked={marked}><Mark mark={marks?.[zone.from + i]} />{i > 0 && part[i - 1].place === row.place ? <span className="sr-only">{row.place}</span> : row.place}</td>
                  <td className="st-name">
                    <Link href={hrefOf(base, { kind: 'team', id: team?.slug ?? row.teamId })} prefetch={false} className="st-link">
                      <span className="st-crest"><TeamLogo team={team} /></span>
                      <TeamName theme={theme} locale={season.locale} text={team?.name ?? '?'} plain />
                    </Link>
                  </td>
                  {columns.map((c) => c.whole?.cell(row) ?? <td key={c.key} data-show={c.show} data-tone={c.tone} className={`st-num ${c.tone === 'strong' ? 'font-logik-extended-bold' : ''}`}>{c.cell(row)}</td>)}
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  );
}
