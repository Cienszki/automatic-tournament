// Tabela's pages: every group side by side, the qualifier's tables stage by stage, one group with
// its crossbox, and before the draw the season's format with its tables empty.

import { useTranslations } from 'next-intl';
import { hrefOf } from '@/features/site';
import { dash } from '../domain/chart';
import type { FormatPreview, PreviewStage, PreviewTable } from '../domain/preview';
import { qualifierSections, type QualifierRow } from '../domain/sections';
import { groupProgress, type GroupView, type TablesView } from '../domain/view';
import { Crossbox } from './Crossbox';
import { GroupStandings } from './GroupStandings';
import { OwnRows } from './OwnRows';
import { LineRow, StandingsTable, TableHead, type Column } from './StandingsTable';
import { TableGrid, TableHeading } from './TableGrid';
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
      {!view.drawn ? <Preview preview={preview} /> : sections.length ? <Qualifier view={view} sections={sections} /> : <Groups view={view} />}
    </div>
  );
}

function Groups({ view }: { view: TablesView }) {
  const { base } = view.schedule;
  return (
    <TableGrid tables={view.groups.map((g) => g.rows.length)}>
      {view.groups.map((g) => (
        <section key={g.id} className="st-one">
          {view.groups.length > 1 && <TableHeading name={g.name} href={hrefOf(base, { kind: 'group', id: g.slug })} color={g.color} medalUrl={g.medalUrl} />}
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
    <TableGrid tables={sections.map((s) => s.rows.length)}>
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

export function GroupScreen({ view, group }: { view: TablesView; group: GroupView }) {
  const t = useTranslations('tables');
  const progress = groupProgress(view, group.id);
  return (
    <div className="tb">
      <PageTitle>{group.name}</PageTitle>
      <OwnRows />
      <TableGrid tables={[Math.max(1, group.rows.length)]} group>
        <section className="st-one">
          <TableHeading name={group.name} color={group.color} medalUrl={group.medalUrl} right={progress ? t(`progress.${progress.kind}`, { n: progress.n, of: progress.of }) : undefined} />
          <GroupStandings view={view} group={group} />
        </section>
        {progress && <section className="st-one"><TableHeading name={t('crossbox')} /><Crossbox view={view} group={group} /></section>}
      </TableGrid>
    </div>
  );
}

// -- Before the draw ------------------------------------------------------------------------------

function EmptyTable({ table }: { table: PreviewTable }) {
  const t = useTranslations('tables');
  const columns = [{ key: 'played', head: t('played') }, { key: 'record', head: t('record') }, { key: 'points', head: t('points') }];
  const name = table.name ?? t(`sections.${table.id}`);
  const marked = table.marks.some(Boolean) ? '' : undefined;
  return (
    <section className="st-one">
      <TableHeading name={name} />
      <div className="st">
        <table aria-label={name}>
          <TableHead columns={columns} />
          {/* One body a part, so that a line can stand between them. */}
          {Array.from({ length: table.rows }, (_, i) => {
            const mark = table.marks[i];
            const line = table.lines.find((l) => l.after === i + 1 && i + 1 < table.rows);
            return (
              <tbody key={i}>
                <tr className="st-row">
                  <td className="st-place" data-marked={marked}>{mark && <span aria-hidden className="st-mark" data-first={mark.first ? '' : undefined} data-last={mark.last ? '' : undefined} style={{ background: mark.color }} />}{i + 1}</td>
                  <td className="st-name"><span className="st-empty" style={{ width: `${30 + ((i * 37) % 30)}%` }} /></td>
                  {columns.map((c) => <td key={c.key} className="st-num" data-tone="muted">–</td>)}
                </tr>
                {line && <LineRow line={line} span={2 + columns.length} />}
              </tbody>
            );
          })}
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
      {preview.tables.length > 0 && <TableGrid tables={preview.tables.map((x) => x.rows)} empty>{preview.tables.map((x) => <EmptyTable key={x.id} table={x} />)}</TableGrid>}
    </>
  );
}
