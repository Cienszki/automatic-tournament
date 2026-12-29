// Tabela's pages: every group side by side, the qualifier's tables stage by stage, one group with
// every number and result, and before the draw the season's format with its tables empty.

import { useTranslations } from 'next-intl';
import { hrefOf } from '@/features/site';
import { dash } from '../domain/chart';
import type { FormatPreview, PreviewStage, PreviewTable } from '../domain/preview';
import { qualifierSections, type QualifierRow } from '../domain/sections';
import type { GroupView, TablesView } from '../domain/view';
import { zonesOf } from '../domain/zones';
import { Crossbox, hasResults } from './Crossbox';
import { GroupStandings } from './GroupStandings';
import { OwnRows } from './OwnRows';
import { StandingsTable, TableHead, ZoneRow, type Column } from './StandingsTable';
import { TableGrid, TableHeading, type TableSize } from './TableGrid';
import './tables.css';

/** The page's name for the reader of a screen: the folder tab already shows it. */
export function PageTitle({ children }: { children: string }) {
  return <h1 data-screen-title tabIndex={-1} className="sr-only">{children}</h1>;
}

/** The first tab's word: "Dywizje", "Grupy" or "Tabela". */
export const tablesWord = (view: Pick<TablesView, 'kind'>): string => `kinds.${view.kind}`;

export function TablesScreen({ view, preview }: { view: TablesView; preview: FormatPreview }) {
  const t = useTranslations('tables');
  const sections = view.shape.lan ? qualifierSections(view) : [];
  return (
    <div className="tb">
      <PageTitle>{t(tablesWord(view))}</PageTitle>
      <OwnRows />
      {!view.drawn ? <Preview preview={preview} /> : sections.length ? <Qualifier view={view} sections={sections} /> : view.groups.length === 1 ? <OneGroup view={view} group={view.groups[0]} /> : <Groups view={view} />}
    </div>
  );
}

const sizeOf = (rows: number, lines: GroupView['lines']): TableSize => ({ rows, zones: lines.length ? zonesOf(rows, lines).length : 0 });

function Groups({ view }: { view: TablesView }) {
  const { base } = view.schedule;
  return (
    <TableGrid tables={view.groups.map((g) => sizeOf(g.rows.length, g.lines))}>
      {view.groups.map((g) => (
        <section key={g.id} className="st-one">
          <TableHeading name={g.name} href={hrefOf(base, { kind: 'group', id: g.slug })} color={g.color} medalUrl={g.medalUrl} />
          <GroupStandings view={view} group={g} />
        </section>
      ))}
    </TableGrid>
  );
}

function Qualifier({ view, sections }: { view: TablesView; sections: ReturnType<typeof qualifierSections> }) {
  const t = useTranslations('tables');
  const columns: Column<QualifierRow>[] = [
    { key: 'record', head: t('record'), tone: 'strong', cell: (r) => dash(r.wins, r.losses) },
    { key: 'games', head: t('games'), tone: 'muted', cell: (r) => dash(r.gamesWon, r.gamesLost) },
  ];
  return (
    <TableGrid tables={sections.map((s) => sizeOf(s.rows.length, s.lines))}>
      {sections.map((s) => (
        <section key={s.id} className="st-one">
          <TableHeading name={t(`sections.${s.id}`)} />
          <StandingsTable view={view.schedule} label={t(`sections.${s.id}`)} rows={s.rows} columns={columns} lines={s.lines} />
        </section>
      ))}
    </TableGrid>
  );
}

// -- One group ------------------------------------------------------------------------------------

function OneGroup({ view, group }: { view: TablesView; group: GroupView }) {
  const t = useTranslations('tables');
  return (
    <TableGrid tables={[sizeOf(Math.max(1, group.rows.length), group.lines)]} group>
      <section className="st-one"><GroupStandings view={view} group={group} full /></section>
      {/* The phone's: a computer has the results in the table itself. */}
      {hasResults(view, group) && <section className="st-one xb-alone"><TableHeading name={t('crossbox')} /><Crossbox view={view} group={group} /></section>}
    </TableGrid>
  );
}

export function GroupScreen({ view, group }: { view: TablesView; group: GroupView }) {
  return (
    <div className="tb">
      <PageTitle>{group.name}</PageTitle>
      <OwnRows />
      <OneGroup view={view} group={group} />
    </div>
  );
}

// -- Before the draw ------------------------------------------------------------------------------

function EmptyTable({ table }: { table: PreviewTable }) {
  const t = useTranslations('tables');
  const columns = [{ key: 'played', head: t('played') }, { key: 'points', head: t('points') }];
  const name = table.name ?? t(`sections.${table.id}`);
  const marked = !table.lines.length && table.marks.some(Boolean) ? '' : undefined;
  return (
    <section className="st-one">
      <TableHeading name={name} />
      <div className="st">
        <table aria-label={name}>
          <TableHead columns={columns} />
          {zonesOf(table.rows, table.lines).map((zone) => (
            <tbody key={zone.from} data-tone={zone.line?.tone}>
              {table.lines.length > 0 && <ZoneRow line={zone.line} span={2 + columns.length} />}
              {Array.from({ length: zone.to - zone.from }, (_, k) => {
                const i = zone.from + k;
                const mark = table.lines.length ? null : table.marks[i];
                return (
                <tr key={i} className="st-row">
                  <td className="st-place" data-marked={marked}>{mark && <span aria-hidden className="st-mark" data-first={mark.first ? '' : undefined} data-last={mark.last ? '' : undefined} style={{ background: mark.color }} />}{i + 1}</td>
                  <td className="st-name"><span className="st-empty" style={{ width: `${30 + ((i * 37) % 30)}%` }} /></td>
                  {columns.map((c) => <td key={c.key} className="st-num" data-tone="muted">–</td>)}
                </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
    </section>
  );
}

function useStage(stage: PreviewStage): { name: string; detail: string | null } {
  const t = useTranslations('tables');
  switch (stage.kind) {
    case 'registration': return { name: t('preview.registration'), detail: stage.of === null ? t('preview.teams', { n: stage.n }) : t('preview.taken', { n: stage.n, of: stage.of }) };
    case 'draw': return { name: t('preview.draw'), detail: null };
    case 'qualifier': return { name: stage.name, detail: t('preview.qualifier', { seeded: stage.seeded, rest: stage.rest }) };
    case 'lan': return { name: t('lines.lan'), detail: t('preview.lan', { n: stage.teams }) };
    case 'bracket': return { name: stage.name, detail: `${t('preview.teams', { n: stage.teams })} · ${t(stage.double ? 'preview.double' : 'preview.single')}` };
    case 'groups': return { name: stage.name, detail: [t('preview.groups', { n: stage.groups }), stage.each ? t('preview.each', { n: stage.each }) : null].filter(Boolean).join(' · ') };
    case 'table': return { name: stage.name, detail: t('preview.teams', { n: stage.teams }) };
  }
}

function Stage({ stage }: { stage: PreviewStage }) {
  const { name, detail } = useStage(stage);
  return (
    <li>
      <span className="st-stage-name font-logik-extended-bold" data-now={stage.now ? '' : undefined}>{name}</span>
      {detail && <span className="st-stage-detail">{detail}</span>}
    </li>
  );
}

export function Preview({ preview }: { preview: FormatPreview }) {
  return (
    <>
      <ol className="st-stages">{preview.stages.map((s) => <Stage key={s.id} stage={s} />)}</ol>
      {preview.tables.length > 0 && <TableGrid tables={preview.tables.map((x) => sizeOf(x.rows, x.lines))} empty>{preview.tables.map((x) => <EmptyTable key={x.id} table={x} />)}</TableGrid>}
    </>
  );
}
