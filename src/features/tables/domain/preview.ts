// The season's format before the draw: its stages in order, and its tables empty with their marks
// and lines. Only stored facts; the words are the page's. Pure.

import { advancing, cutLines, placeMarks, type CutLine, type Highlight, type PlaceMark } from '@/features/formats';
import { bracketAhead, LAN_TEAMS } from './bracket';
import { sentByMarks, type TablesData } from './standings';
import type { TablesView } from './view';

/** What the tournament's settings say of its registration. */
export interface Registration {
  open: boolean;
  /** Teams signed up, without the rejected ones, and how many there is room for (null: no limit). */
  signedUp: number;
  limit: number | null;
}

export type PreviewStage = { id: string; now: boolean } & (
  | { kind: 'registration'; n: number; of: number | null }
  | { kind: 'draw' }
  | { kind: 'qualifier'; name: string; seeded: number; rest: number }
  | { kind: 'lan'; teams: number }
  | { kind: 'bracket'; name: string; teams: number; double: boolean }
  /** `each`: how many of every group go on; null where nothing says so, and in a league. */
  | { kind: 'groups'; name: string; groups: number; each: number | null }
  | { kind: 'table'; name: string; teams: number }
);

export interface PreviewTable {
  id: string;
  /** Null for the qualifier's own tables, which the page names by their id (`seeded`, `swiss`). */
  name: string | null;
  rows: number;
  marks: (PlaceMark | null)[];
  lines: CutLine[];
}

export interface FormatPreview { stages: PreviewStage[]; tables: PreviewTable[] }

/** The field the LAN qualifier is made for: a seeded four and a Swiss of eight. */
const LAN_FIELD = 12;

/** How many teams each group is expected to have. */
const share = (places: number, groups: number) => Math.max(2, Math.round(places / Math.max(1, groups)));

export function formatPreview(view: TablesView, data: TablesData, { open, signedUp, limit }: Registration): FormatPreview {
  const { schedule: { season }, shape } = view;
  const league = season.format === 'league';
  const places = Math.max(limit ?? 0, signedUp);
  const ahead = bracketAhead(season, shape, sentByMarks(data.tables));
  const highlightsOf = (stageId: string): { id: string; highlights: Highlight[] }[] => data.tables.filter((t) => t.stageId === stageId).map((t) => ({ id: t.groupId, highlights: t.highlights }));
  const eachOf = (groups: { highlights: Highlight[] }[]) => (league || !groups.length ? 0 : advancing({ highlights: groups[0].highlights, groups: groups.length, bracket: ahead }));
  const stages: PreviewStage[] = [
    { id: 'registration', kind: 'registration', now: open, n: signedUp, of: limit },
    { id: 'draw', kind: 'draw', now: !open },
  ];
  const tables: PreviewTable[] = [];
  let sent = 0;
  for (const s of season.stages) {
    const base = { id: s.id, now: false, name: s.name };
    const groups = highlightsOf(s.id);
    if (s.kind === 'bracket') {
      // A bracket with free passes holds fewer teams than places: as many as the groups send on.
      if (shape.bracket) stages.push({ ...base, kind: 'bracket', teams: sent || shape.bracket.teams, double: shape.bracket.type === 'double' });
    } else if (s.kind === 'swiss' && shape.lan) {
      const rest = limit || signedUp >= LAN_FIELD ? places - LAN_TEAMS : LAN_FIELD - LAN_TEAMS;
      stages.push({ ...base, kind: 'qualifier', seeded: LAN_TEAMS, rest }, { id: 'lan', now: false, kind: 'lan', teams: LAN_TEAMS });
      tables.push(
        { id: 'seeded', name: null, rows: LAN_TEAMS, marks: [], lines: [{ after: 2, kind: 'lan', tone: 'in' }, { after: LAN_TEAMS, kind: 'qualifierFinal', tone: 'step' }] },
        { id: 'swiss', name: null, rows: rest, marks: [], lines: rest > 2 ? [{ after: 2, kind: 'qualifierFinal', tone: 'in' }, { after: rest, kind: 'places', tone: 'step' }] : [] },
      );
    } else {
      const each = eachOf(groups);
      sent = each * groups.length;
      stages.push(groups.length > 1 ? { ...base, kind: 'groups', groups: groups.length, each: each || null } : { ...base, kind: 'table', teams: places });
      const rows = share(places, groups.length);
      if (!tables.length) for (const g of groups) {
        const name = season.groups.find((x) => x.id === g.id)?.name ?? '';
        tables.push({ id: g.id, name, rows, marks: placeMarks(g.highlights, rows), lines: cutLines({ highlights: g.highlights, rows, league, groups: groups.length, bracket: ahead }) });
      }
    }
  }
  return { stages, tables };
}
