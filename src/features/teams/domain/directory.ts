// The teams as Drużyny's band shows them: every team's header, in the order of the stripes. The band
// has them all from the start, so another team's header is there at once. Pure; plain JSON.

import { teamColors } from './colors';
import { standingAmong, teamMmr, teamScore, type Season, type Standing, type TeamRow } from './season';
import { takesPart, type TeamStatus } from './status';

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
  /** The logo is a flag. */
  flag: boolean;
  /** Set only when it says something at this point of the tournament. */
  status: TeamStatus | null;
  /** It no longer plays: drawn without its colours. */
  out: boolean;
  /** Its division or group, where the first stage has several. */
  group: string | null;
  /** Where it finished, once its tournament is over: the first and the last of the places it shares. */
  place: [from: number, to: number] | null;
  /** The team it plays next, by its name in addresses. */
  rival: string | null;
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
  if (!season.drawn || status === 'rejected') return status;
  if (status === 'banned' || status === 'warning') return status;
  // Once everything is played most teams are out, and the table says how far each came.
  return status === 'eliminated' && !season.over ? status : null;
}

/** What is stored about the logo the team has now, not about an earlier one. */
const crestNow = (team: TeamRow) => (team.crest && team.crest.logo === team.logoUrl ? team.crest : null);

function shapeOf(team: TeamRow): CrestShape | null {
  const c = crestNow(team);
  if (!c || c.background === undefined || !c.x || !c.y) return null;
  return { ratio: c.ratio, background: c.background, x: c.x, y: c.y };
}

/** Each team's group in the first stage that has more than one. */
function groupNames(season: Season): Map<string, string> {
  const { stages, groups, groupTeams } = season.rows;
  const several = [...stages].sort((a, b) => a.position - b.position).find((s) => groups.filter((g) => g.stageId === s.id).length > 1);
  const names = new Map(groups.filter((g) => g.stageId === several?.id).map((g) => [g.id, g.name]));
  return new Map(groupTeams.flatMap((x) => (names.has(x.groupId) ? [[x.teamId, names.get(x.groupId)!] as const] : [])));
}

function rivalOf({ schedule, slugOf }: Season, teamId: string): string | null {
  const next = schedule.nextOf.get(teamId);
  return next ? slugOf.get((next.a === teamId ? next.b : next.a) ?? '') ?? null : null;
}

/**
 * The team Drużyny opens with: whoever plays now, else whoever plays next; after the tournament its
 * winner; before the draw the first of the list (owner, 2026-12-30).
 */
export function openingTeam(season: Season, teams: readonly TeamHeader[]): string | null {
  const inside = new Set(teams.filter(takesPart).map((t) => t.id));
  const { matches } = season.schedule.season;
  const live = matches.find((m) => m.status === 'live');
  const next = [...season.schedule.nextOf.values()].sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity))[0];
  const winner = Object.entries(season.places ?? {}).find(([id, [from, to]]) => from === 1 && to === 1 && inside.has(id))?.[0];
  return [live?.a, live?.b, next?.a, next?.b, winner].find((id) => id && inside.has(id)) ?? teams.find(takesPart)?.id ?? null;
}

/**
 * Every team, by name in the tournament's language: a team never changes its place. The rejected ones
 * are here for their own pages (`takesPart` leaves them out of a list), without a place among the others.
 */
export function teamDirectory(season: Season, locale: string): TeamHeader[] {
  const collator = new Intl.Collator(locale, { sensitivity: 'base' });
  const list = [...season.rows.teams].sort((a, b) => collator.compare(a.name.trim(), b.name.trim()) || (a.id < b.id ? -1 : 1));
  const [inside, outside] = [list.filter(takesPart), list.filter((t) => !takesPart(t))];
  const ranked = (value: (team: TeamRow) => number | null) => {
    const all = inside.map(value);
    return (team: TeamRow) => standingAmong(value(team), takesPart(team) ? all : [value(team)]);
  };
  const [scoreOf, mmrOf] = [ranked((t) => teamScore(season, t.id)), ranked((t) => teamMmr(season, t.id).total || null)];
  const groups = groupNames(season);
  const colors = teamColors([...inside, ...outside].map((t) => ({ id: t.id, registeredAt: t.registeredAt, logoColor: crestNow(t)?.color ?? null })));
  return list.map((t): TeamHeader => {
    const x = season.model?.teamById.get(t.id);
    const status = statusShown(season, t.status);
    const mmr = mmrOf(t);
    const motto = text(t.motto);
    return {
      id: t.id, slug: season.slugOf.get(t.id)!, name: t.name.trim(), tag: text(t.tag), motto: motto && !NO_MOTTO.test(motto) ? motto : null,
      logo: text(t.logoUrl), color: colors.get(t.id)!, shape: shapeOf(t), flag: crestNow(t)?.flag === true,
      status, out: status === 'banned' || status === 'eliminated' || status === 'rejected', group: groups.get(t.id) ?? null,
      place: season.places?.[t.id] ?? null, rival: rivalOf(season, t.id), captain: text(t.captainDiscord),
      record: x && x.games.length > 0 ? [x.wins, x.losses] : null,
      score: scoreOf(t),
      mmr: mmr && { ...mmr, average: teamMmr(season, t.id).average },
    };
  });
}
