// Tabela without React (WP-83): who advances from a group (the lines a table draws), the LAN
// qualifier's standings stage by stage, and the format as it will be, for the time before the draw.

import { limitOf } from '../fixtures/registration';
import { t } from '../text';
import { singleName } from './bracket';
import type { Season, SeasonMatch, Table } from './season';
import type { Group, Team } from './world';

/**
 * A line under row `after` (1-based): the teams above it go on (`in`), go on a round further than the
 * next ones (`step`), or the ones below drop (`out`).
 */
export interface Line { after: number; label: string; tone: 'in' | 'step' | 'out' }

/** The organizer's mark of a place: its own colour, and whether the row is the first or the last of its mark. */
export interface Mark { color: string; first: boolean; last: boolean }

/** The organizer's marks row by row; several at one end follow one another (the live site's order). */
export function marksOf(group: Pick<Group, 'highlights'>, rows: number): (Mark | null)[] {
  const out: (Mark | null)[] = Array.from({ length: rows }, () => null);
  let top = 0;
  let bottom = 0;
  for (const h of group.highlights) {
    const start = h.from === 'top' ? top : rows - bottom - h.count;
    for (let i = Math.max(0, start); i < Math.min(rows, start + h.count); i++) out[i] ??= { color: h.color, first: i === start, last: i === start + h.count - 1 };
    if (h.from === 'top') top += h.count; else bottom += h.count;
  }
  return out;
}

/** Two marks at the top of groups whose bracket gives as many free passes: the first go a round further. */
function twoSteps(season: Season, group: Group): Line[] | null {
  const tops = group.highlights.filter((h) => h.from === 'top');
  const bracket = season.world.matches.filter((m) => m.stageKind === 'bracket' && m.round === 1 && m.side === 'upper');
  const groups = season.world.groups.filter((g) => g.stageId === group.stageId).length;
  if (tops.length !== 2 || !bracket.length || bracket.filter((m) => m.bye).length !== tops[0].count * groups) return null;
  return [
    { after: tops[0].count, label: singleName(bracket.length / 2, 2), tone: 'step' },
    { after: tops[0].count + tops[1].count, label: singleName(bracket.length, 1), tone: 'in' },
  ];
}

/** How many of each group the organizer's marks send on; null without marks. */
const marked = (groups: readonly Group[]): number | null => groups[0]?.highlights.filter((h) => h.from === 'top').reduce((n, h) => n + h.count, 0) || null;

/** How many of a group go on to the bracket when the organizer marked nothing: the bracket's size shared by the groups. */
function sharedOut(season: Season, groups: number): number | null {
  const bracket = season.world.stages.find((s) => s.kind === 'bracket');
  const size = Number((bracket?.settings as { teams?: unknown } | undefined)?.teams) || 0;
  return size && groups ? Math.floor(size / groups) : null;
}

/**
 * The lines of a group's table. The organizer's own marks win (the places at the top that go on, at
 * the bottom that drop or go down); otherwise the bracket's size shared by the groups. A league's
 * division goes up and down; groups before a bracket go on to the playoffs.
 */
export function linesOf(season: Season, group: Group, rows: number): Line[] {
  const league = season.has.divisions;
  const top = group.highlights.filter((h) => h.from === 'top').reduce((n, h) => n + h.count, 0);
  const bottom = group.highlights.filter((h) => h.from === 'bottom').reduce((n, h) => n + h.count, 0);
  const up = league ? t('standings.up') : t('standings.advance');
  const out: Line[] = [];
  if (top > 0 && top < rows) out.push(...(twoSteps(season, group) ?? [{ after: top, label: up, tone: 'in' as const }]));
  if (bottom > 0 && bottom < rows && rows - bottom !== top) out.push({ after: rows - bottom, label: league ? t('standings.down') : t('standings.out'), tone: 'out' });
  if (out.length || group.highlights.length || league) return out;
  const n = season.has.bracket ? sharedOut(season, season.world.groups.filter((g) => g.stageId === group.stageId).length) : null;
  return n && n < rows ? [{ after: n, label: up, tone: 'in' }] : [];
}

export const tableLines = (season: Season, table: Table): Line[] => linesOf(season, table.group, table.rows.length);

// -- Teams level on points ------------------------------------------------------------------------

/** What put level teams in this order: a column per tie-break rule, a row per team, best first. */
export interface Tie { rules: string[]; rows: { team: Team; values: (number | null)[]; /** The column that put it above the next one. */ by: number | null }[] }

/** Why a group's teams on equal points stand as they stand, by team; nobody before the first match. */
export function tiesOf(table: Table): Map<string, Tie> {
  const out = new Map<string, Tie>();
  const applied = new Map(table.standings.standings.rows.map((r) => [r.teamId, r.tiebreakers]));
  const levels = new Map<number, Table['rows'][number][]>();
  for (const r of table.rows) if (r.played > 0) levels.set(r.points, [...(levels.get(r.points) ?? []), r]);
  for (const rows of levels.values()) {
    const rules = [...new Set(rows.flatMap((r) => (applied.get(r.team.id) ?? []).map((x) => x.rule as string)))];
    if (rows.length < 2 || !rules.length) continue;
    const values = rows.map((r) => rules.map((rule) => applied.get(r.team.id)?.find((x) => x.rule === rule)?.value ?? null));
    const by = values.map((v, i) => { const k = i + 1 < values.length ? rules.findIndex((_, j) => v[j] !== null && values[i + 1][j] !== v[j]) : -1; return k < 0 ? null : k; });
    const tie: Tie = { rules, rows: rows.map((r, i) => ({ team: r.team, values: values[i], by: by[i] })) };
    for (const r of rows) out.set(r.team.id, tie);
  }
  return out;
}

// -- The LAN qualifier ----------------------------------------------------------------------------

export interface QualifierRow {
  team: Team;
  /** The place in this table; teams level on series and games share it. */
  place: number;
  w: number;
  l: number;
  gw: number;
  gl: number;
  /** This table's matches of the team that are over or on, oldest first. */
  matches: SeasonMatch[];
}
export type SectionId = 'A' | 'B' | 'F' | 'P' | 'final';
export interface QualifierSection { id: SectionId; name: string; rows: QualifierRow[]; lines: Line[]; /** The first place this table decides (the final order: 1; places 7+: 7). */ from: number }

const done = (m: SeasonMatch) => m.status === 'done' || m.status === 'bye';

function standing(season: Season, teams: readonly Team[], matches: readonly SeasonMatch[]): Omit<QualifierRow, 'place'>[] {
  return teams.map((team) => {
    const mine = matches.filter((m) => m.a === team.id || m.b === team.id).filter((m) => done(m) || m.status === 'live');
    let w = 0; let l = 0; let gw = 0; let gl = 0;
    for (const m of mine) {
      if (m.status === 'bye') { w++; continue; }
      if (m.status !== 'done') continue;
      const own = (m.a === team.id ? m.scoreA : m.scoreB) ?? 0;
      const other = (m.a === team.id ? m.scoreB : m.scoreA) ?? 0;
      gw += own; gl += other;
      if (m.winnerId === team.id) w++; else if (m.winnerId) l++;
    }
    return { team, w, l, gw, gl, matches: mine.filter((m) => m.status !== 'bye') };
  });
}

/** Best record first, then games; teams level on both share a place. `order` breaks the rest (seed). */
function ranked(rows: Omit<QualifierRow, 'place'>[], order: (id: string) => number): QualifierRow[] {
  const key = (r: Omit<QualifierRow, 'place'>) => [r.w, -r.l, r.gw - r.gl] as const;
  const sorted = [...rows].sort((a, b) => b.w - a.w || a.l - b.l || (b.gw - b.gl) - (a.gw - a.gl) || order(a.team.id) - order(b.team.id));
  return sorted.map((r, i) => {
    const first = sorted.findIndex((x) => key(x).every((v, k) => v === key(r)[k]));
    return { ...r, place: (first < 0 ? i : first) + 1 };
  });
}

/**
 * The qualifier's tables at this moment: the seeded four and the Swiss field while they play; then the
 * seeded four (decided), the qualifier's final and the matches for places 7 and on; once every place
 * is certain, the final order alone. Each with the line that sends teams to the LAN or the final.
 */
export function qualifierSections(season: Season): QualifierSection[] {
  const view = season.lan;
  if (!view) return [];
  const { sim, after } = view;
  const teams = season.world.teams.filter((x) => x.group);
  const seed = new Map(view.teams.map((x) => [x.id, x.seed]));
  const order = (id: string) => seed.get(id) ?? 99;
  const lq = season.matches.filter((m) => m.lqStage);
  const of = (stage: string) => lq.filter((m) => m.lqStage === stage);
  const inStage = (stage: string) => new Set(of(stage).flatMap((m) => [m.a, m.b]).filter((x): x is string => !!x));
  const lan = t('standings.lan');

  // Every place is certain: the final order, places 1 to n.
  const certain = sim.placements.length === teams.length && sim.placements.every((p) => p.round <= after);
  if (certain) {
    const rows = standing(season, teams, lq);
    const byId = new Map(rows.map((r) => [r.team.id, r]));
    const list = sim.placements.flatMap((p) => { const r = byId.get(p.teamId); return r ? [{ ...r, place: p.place }] : []; });
    const lanCount = sim.placements.filter((p) => p.lan).length;
    return [{ id: 'final', name: t('standings.order'), rows: list, lines: lanCount ? [{ after: lanCount, label: lan, tone: 'in' }] : [], from: 1 }];
  }

  const groupA = new Set(sim.groupA);
  const seeded: QualifierSection = {
    id: 'A', name: t('standings.seeded'), from: 1,
    rows: ranked(standing(season, teams.filter((x) => groupA.has(x.id)), of('A')), order),
    lines: [{ after: 2, label: lan, tone: 'in' }],
  };
  const finalists = inStage('F');
  if (!finalists.size && !inStage('P').size) {
    const field = teams.filter((x) => !groupA.has(x.id));
    return [seeded, { id: 'B', name: t('places.swiss'), from: 1, rows: ranked(standing(season, field, of('B')), order), lines: [{ after: 2, label: t('standings.final'), tone: 'in' }] }];
  }
  const final: QualifierSection = {
    id: 'F', name: t('standings.final'), from: 1,
    rows: ranked(standing(season, teams.filter((x) => finalists.has(x.id)), of('F')), order),
    lines: [{ after: 2, label: lan, tone: 'in' }],
  };
  const rest = teams.filter((x) => !groupA.has(x.id) && !finalists.has(x.id));
  // The places matches carry the Swiss record.
  const places: QualifierSection = { id: 'P', name: t('standings.places'), from: 7, rows: ranked(standing(season, rest, [...of('B'), ...of('P')]), order), lines: [] };
  return [seeded, final, places];
}

// -- Before the draw ------------------------------------------------------------------------------

export interface PreviewTable { key: string; name: string; rows: number; lines: Line[]; marks?: (Mark | null)[]; color?: string | null; tier?: number | null }
export interface PreviewStage { id: string; name: string; detail: string; kind: 'stage' | 'bracket' }
export interface FormatPreview {
  stages: PreviewStage[];
  /** The tables as they will be, without teams. */
  tables: PreviewTable[];
  signedUp: number;
  places: number;
}

const groupWord = (n: number) => t('standings.groupsOf', { n });

/** The season's format before the draw: its stages in order, and its tables empty with their lines. */
export function formatPreview(season: Season): FormatPreview {
  const { world } = season;
  const places = limitOf(world) ?? world.teams.length;
  const stages = [...world.stages].sort((a, b) => a.position - b.position);
  const sizeOf = (g: Group) => world.bundle.groupTeams.filter((x) => x.groupId === g.id).length || Math.max(2, Math.round(places / Math.max(1, world.groups.length)));
  const out: PreviewStage[] = [];
  let tables: PreviewTable[] = [];
  for (const s of stages) {
    const groups = world.groups.filter((g) => g.stageId === s.id);
    if (s.kind === 'swiss' && season.has.lan) {
      const seeded = world.bundle.lanGroupA.length || 4;
      out.push({ id: s.id, name: s.name, detail: t('standings.qualifierDetail', { seeded, rest: places - seeded }), kind: 'stage' });
      tables = [
        { key: 'A', name: t('standings.seeded'), rows: seeded, lines: [{ after: 2, label: t('standings.lan'), tone: 'in' }] },
        { key: 'B', name: t('places.swiss'), rows: places - seeded, lines: [{ after: 2, label: t('standings.final'), tone: 'in' }] },
      ];
    } else if (s.kind === 'bracket') {
      const settings = s.settings as { type?: unknown; teams?: unknown };
      // A bracket with free passes holds fewer teams than places: as many as the groups send on.
      const sent = marked(world.groups);
      const n = sent && !season.has.divisions ? sent * world.groups.length : Number(settings.teams) || 0;
      const detail = season.has.lan ? t('standings.lanDetail', { n: 4 }) : [n ? t('standings.teams', { n }) : null, settings.type === 'double' ? t('standings.double') : t('standings.single')].filter(Boolean).join(' · ');
      out.push({ id: s.id, name: season.has.lan ? t('places.lan') : s.name, detail, kind: 'bracket' });
    } else {
      const each = groups.length ? marked(groups) ?? sharedOut(season, groups.length) : null;
      const detail = groups.length > 1
        ? [groupWord(groups.length), season.has.divisions ? null : each ? t('standings.eachAdvance', { n: each }) : null].filter(Boolean).join(' · ')
        : t('standings.teams', { n: places });
      out.push({ id: s.id, name: s.name, detail, kind: 'stage' });
      if (!tables.length) tables = groups.map((g) => ({ key: g.id, name: g.name, rows: sizeOf(g), lines: linesOf(season, g, sizeOf(g)), marks: marksOf(g, sizeOf(g)), color: g.color, tier: g.tier }));
    }
  }
  return { stages: out, tables, signedUp: season.signedUp.length, places };
}
