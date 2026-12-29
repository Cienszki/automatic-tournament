// The readable address of every match, `/<tournament>/matches/<slug>` (NAVIGATION.md section 14 (e)):
//
//   psy-vs-puck-it, psy-vs-puck-it-2    two teams known when the match was made, their second meeting
//   semifinal-1, final, upper-round-2-1 a slot of a bracket that waits for its teams, by its round
//   psy-bye                             a free round
//
// A slug is given once, when the match is made, and never changes after it (teams that come into a
// bracket slot later, a new date, a team's new name): links keep working. Used by everything that
// makes matches: the import, the seed, the moments tool, and later the commands. drizzle/0002 gave
// the rows that were there before it theirs by the same rules. Pure.

import { bracketRounds } from '@/features/formats';
import { slugify, uniqueSlug } from '@/platform/text';

export interface SluggedMatch {
  id: string;
  stageId: string;
  round: number;
  matchday?: number | null;
  replacesMatchId?: string | null;
  teamAId?: string | null;
  teamBId?: string | null;
  status?: string;
  bracketSide?: string | null;
  bracketPosition?: number | null;
  nextWinnerMatchId?: string | null;
  nextLoserMatchId?: string | null;
}

export interface SlugContext {
  stages: readonly { id: string; position?: number | null; kind: string }[];
  teams: readonly { id: string; name: string }[];
  /** Slugs that matches already have, by match id: they are kept, and nobody else gets them. */
  existing?: ReadonlyMap<string, string>;
}

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** The slugs of all of one tournament's matches, by match id. */
export function matchSlugs(matches: readonly SluggedMatch[], { stages, teams, existing = new Map() }: SlugContext): Map<string, string> {
  const position = new Map(stages.map((s) => [s.id, s.position ?? 0]));
  const names = new Map(teams.map((t) => [t.id, slugify(t.name) || slugify(t.id)]));
  const slots = bracketSlots(matches, stages);
  const baseOf = (m: SluggedMatch): string => {
    const [a, b] = [m.teamAId, m.teamBId].map((id) => (id ? names.get(id) ?? slugify(id) : null));
    const slot = slots.get(m.id);
    if (slot?.fed) return slot.slug;
    if (a && b) return `${a}-vs-${b}`;
    if ((a || b) && m.status === 'bye') return `${a ?? b}-bye`;
    return slot?.slug ?? `round-${m.round}`;
  };
  // Oldest first, so that a second meeting is the one with -2: by stage, round and matchday.
  const ordered = [...matches].sort((x, y) => (position.get(x.stageId) ?? 0) - (position.get(y.stageId) ?? 0) || x.round - y.round
    || (x.matchday ?? 0) - (y.matchday ?? 0) || Number(!!x.replacesMatchId) - Number(!!y.replacesMatchId) || byText(x.id, y.id));
  const taken = new Set(existing.values());
  return new Map(ordered.map((m) => [m.id, existing.get(m.id) ?? uniqueSlug(baseOf(m), taken)]));
}

/** A bracket match by its round and place in it, and whether another match sends a team into it. */
function bracketSlots(matches: readonly SluggedMatch[], stages: SlugContext['stages']): Map<string, { slug: string; fed: boolean }> {
  const out = new Map<string, { slug: string; fed: boolean }>();
  const fed = new Set(matches.flatMap((m) => [m.nextWinnerMatchId, m.nextLoserMatchId]).filter(Boolean));
  for (const stage of stages.filter((s) => s.kind === 'bracket')) {
    const mine = matches.filter((m) => m.stageId === stage.id && m.bracketSide)
      .sort((a, b) => (a.bracketPosition ?? 0) - (b.bracketPosition ?? 0) || byText(a.id, b.id));
    const rounds = bracketRounds(mine.map((m) => ({ id: m.id, side: m.bracketSide ?? null, round: m.round, nextWinnerMatchId: m.nextWinnerMatchId ?? null })));
    for (const m of mine) {
      const { key } = rounds.get(m.id)!;
      const inRound = mine.filter((x) => rounds.get(x.id)!.key === key);
      out.set(m.id, { slug: inRound.length > 1 ? `${key}-${inRound.indexOf(m) + 1}` : key, fed: fed.has(m.id) });
    }
  }
  return out;
}
