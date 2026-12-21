// Tabela without React (WP-83): who advances from a group (the lines a table draws), the LAN
// qualifier's standings stage by stage, and the format as it will be, for the time before the draw.

import { placesOf } from '../fixtures/registration';
import { t } from '../text';
import type { Season, SeasonMatch, Table } from './season';
import type { Group, Team } from './world';

/** A line under row `after` (1-based): the teams above it go on (`in`) or the ones below drop (`out`). */
export interface Line { after: number; label: string; tone: 'in' | 'out' }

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
  if (top > 0 && top < rows) out.push({ after: top, label: up, tone: 'in' });
  if (bottom > 0 && bottom < rows && rows - bottom !== top) out.push({ after: rows - bottom, label: league ? t('standings.down') : t('standings.out'), tone: 'out' });
  if (out.length || group.highlights.length || league) return out;
  const n = season.has.bracket ? sharedOut(season, season.world.groups.filter((g) => g.stageId === group.stageId).length) : null;
  return n && n < rows ? [{ after: n, label: up, tone: 'in' }] : [];
}

export const tableLines = (season: Season, table: Table): Line[] => linesOf(season, table.group, table.rows.length);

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

export interface PreviewTable { key: string; name: string; rows: number; lines: Line[]; color?: string | null; tier?: number | null }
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
  const places = placesOf(world);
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
      const n = Number(settings.teams) || 0;
      const detail = season.has.lan ? t('standings.lanDetail', { n: 4 }) : [n ? t('standings.teams', { n }) : null, settings.type === 'double' ? t('standings.double') : t('standings.single')].filter(Boolean).join(' · ');
      out.push({ id: s.id, name: season.has.lan ? t('places.lan') : s.name, detail, kind: 'bracket' });
    } else {
      const each = groups.length ? sharedOut(season, groups.length) : null;
      const detail = groups.length > 1
        ? [groupWord(groups.length), season.has.divisions ? null : each ? t('standings.eachAdvance', { n: each }) : null].filter(Boolean).join(' · ')
        : t('standings.teams', { n: places });
      out.push({ id: s.id, name: s.name, detail, kind: 'stage' });
      if (!tables.length) tables = groups.map((g) => ({ key: g.id, name: g.name, rows: sizeOf(g), lines: linesOf(season, g, sizeOf(g)), color: g.color, tier: g.tier }));
    }
  }
  return { stages: out, tables, signedUp: season.signedUp.length, places };
}
