// A standings table: the place, the crest and the whole name, the numbers that decide the order, the
// organizer's marks at the rows' edge and the line that says who goes on. The rows fill a
// computer's window (tables.css). A row opens its team; the visitor's own row is lit in the browser
// (OwnRows.tsx).

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';
import { columnName, type CutLine, type PlaceMark } from '@/features/formats';
import type { ScheduleView } from '@/features/schedule';
import { TeamName } from '@/features/schedule/view';
import { hrefOf } from '@/features/site';
import { TeamLogo } from '@/ui/TeamLogo';

/** A column. `show`: always, from a medium table (`medium`) or only in a wide one (`wide`). */
export interface Column<R> { key: string; head: string; cell: (row: R) => ReactNode; show?: 'medium' | 'wide'; tone?: 'strong' | 'muted' }

interface Row { teamId: string; place: number }

const Mark = ({ mark }: { mark: PlaceMark | null | undefined }) =>
  (mark ? <span aria-hidden className="st-mark" data-first={mark.first ? '' : undefined} data-last={mark.last ? '' : undefined} style={{ background: mark.color }} /> : null);

/** What a line says: "Awans do playoffów", "Ćwierćfinał", "LAN". */
export function LineRow({ line, span }: { line: CutLine; span: number }) {
  const t = useTranslations('tables');
  const r = useTranslations('rounds');
  return <tr className="st-line" data-tone={line.tone}><td colSpan={span}><div><span>{line.kind === 'round' ? columnName(r, line.round) : t(`lines.${line.kind}`)}</span></div></td></tr>;
}

export function TableHead<R>({ columns }: { columns: readonly Pick<Column<R>, 'key' | 'head' | 'show'>[] }) {
  const t = useTranslations('tables');
  return (
    <thead>
      <tr>
        <th scope="col"><span className="sr-only">{t('place')}</span></th>
        <th scope="col" className="st-team"><span className="sr-only">{t('team')}</span></th>
        {columns.map((c) => <th key={c.key} scope="col" data-show={c.show}>{c.head}</th>)}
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
        <tbody>
          {rows.map((row, i) => {
            const team = season.teams.get(row.teamId);
            return (
              <Fragment key={row.teamId}>
                <tr className="st-row" data-team={row.teamId}>
                  {/* A place shared with the row above is not repeated. */}
                  <td className="st-place" data-marked={marked}><Mark mark={marks?.[i]} />{i > 0 && rows[i - 1].place === row.place ? <span className="sr-only">{row.place}</span> : row.place}</td>
                  <td className="st-name">
                    <Link href={hrefOf(base, { kind: 'team', id: team?.slug ?? row.teamId })} prefetch={false} className="st-link">
                      <span className="st-crest"><TeamLogo name={team?.name ?? '?'} src={team?.logoUrl ?? null} fallbackClassName="st-initial" /></span>
                      <TeamName theme={theme} locale={season.locale} text={team?.name ?? '?'} plain />
                    </Link>
                  </td>
                  {columns.map((c) => <td key={c.key} data-show={c.show} data-tone={c.tone} className={`st-num ${c.tone === 'strong' ? 'font-logik-extended-bold' : ''}`}>{c.cell(row)}</td>)}
                </tr>
                {lines.filter((l) => l.after === i + 1 && i + 1 < rows.length).map((l) => <LineRow key={l.after} line={l} span={2 + columns.length} />)}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
