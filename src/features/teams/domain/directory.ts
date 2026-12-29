// The teams as Drużyny's band shows them: every team's header, in the order of the stripes. The band
// has them all from the start, so another team's header is there at once. Pure; plain JSON.

import { teamColors } from './colors';
import { standingAmong, teamMmr, teamScore, type Season, type Standing, type TeamRow, type TeamStatus } from './season';

/** How a logo is drawn (`teams.crest`); null for a photo, a flag, or a logo nobody measured. */
export interface CrestShape { ratio: number; background: string; x: [number, number]; y: [number, number] }

export interface TeamHeader {
  id: string;
  slug: string;
  name: string;
  tag: string | null;
  motto: string | null;
  logo: string | null;
  color: string;
  shape: CrestShape | null;
  /** Set only when it says something at this point of the tournament. */
  status: TeamStatus | null;
  /** It no longer plays: drawn without its colours. */
  out: boolean;
  /** Its division or group, where the first stage has several. */
  group: string | null;
  /** The captain's Discord name. */
  captain: string | null;
  /** Games won and lost. */
  record: [number, number] | null;
  score: Standing | null;
  mmr: (Standing & { average: number }) | null;
}

/** Registration forms were answered with "brak motto": that is no motto. */
const NO_MOTTO = /^brak mott[ao]?$/i;
const text = (s: string | null) => s?.trim() || null;

/** Before the draw a team waits for the organizer; after it only what stops a team from playing is worth a word. */
export function statusShown(season: Season, status: TeamStatus): TeamStatus | null {
  if (!season.drawn) return status;
  if (status === 'banned' || status === 'warning') return status;
  // Once everything is played most teams are out, and the table says how far each came.
  return status === 'eliminated' && !season.over ? status : null;
}

function shapeOf(team: TeamRow): CrestShape | null {
  const c = team.crest;
  // Measured for another picture than the one the team has now.
  if (!c || c.logo !== team.logoUrl || c.background === undefined || !c.x || !c.y) return null;
  return { ratio: c.ratio, background: c.background, x: c.x, y: c.y };
}

/** Each team's group in the first stage that has more than one. */
function groupNames(season: Season): Map<string, string> {
  const { stages, groups, groupTeams } = season.rows;
  const several = [...stages].sort((a, b) => a.position - b.position).find((s) => groups.filter((g) => g.stageId === s.id).length > 1);
  const names = new Map(groups.filter((g) => g.stageId === several?.id).map((g) => [g.id, g.name]));
  return new Map(groupTeams.flatMap((x) => (names.has(x.groupId) ? [[x.teamId, names.get(x.groupId)!] as const] : [])));
}

/** Every team, by name in the tournament's language: a team never changes its place. */
export function teamDirectory(season: Season, locale: string): TeamHeader[] {
  const collator = new Intl.Collator(locale, { sensitivity: 'base' });
  const list = [...season.rows.teams].sort((a, b) => collator.compare(a.name.trim(), b.name.trim()) || (a.id < b.id ? -1 : 1));
  const scores = new Map(list.map((t) => [t.id, teamScore(season, t.id)]));
  const mmrs = new Map(list.map((t) => [t.id, teamMmr(season, t.id)]));
  const allScores = [...scores.values()];
  const allMmr = [...mmrs.values()].map((m) => m.total || null);
  const groups = groupNames(season);
  const colors = teamColors(list.map((t) => ({ id: t.id, registeredAt: t.registeredAt, logoColor: (t.crest?.logo === t.logoUrl && t.crest?.color) || null })));
  return list.map((t): TeamHeader => {
    const x = season.model?.teamById.get(t.id);
    const status = statusShown(season, t.status);
    const mmr = standingAmong(mmrs.get(t.id)!.total || null, allMmr);
    const motto = text(t.motto);
    return {
      id: t.id, slug: season.slugOf.get(t.id)!, name: t.name.trim(), tag: text(t.tag), motto: motto && !NO_MOTTO.test(motto) ? motto : null,
      logo: text(t.logoUrl), color: colors.get(t.id)!, shape: shapeOf(t),
      status, out: status === 'banned' || status === 'eliminated', group: groups.get(t.id) ?? null, captain: text(t.captainDiscord),
      record: x && x.games.length > 0 ? [x.wins, x.losses] : null,
      score: standingAmong(scores.get(t.id)!, allScores),
      mmr: mmr && { ...mmr, average: mmrs.get(t.id)!.average },
    };
  });
}
