// FIXTURE: a showmatch and a replayed match, which no local tournament has. Both stand near the
// match day of the picker, so the owner can see their marks. The replay keeps its real result; the
// match it replaced (an earlier evening, stopped at 1:1) and the showmatch count nowhere.

import type { Bundle } from '../types';
import type { MatchDraft } from '../season/world';

const HOUR = 3600_000;
const DAY = 24 * HOUR;

export function extraMatches(bundle: Bundle, drafts: readonly MatchDraft[]): MatchDraft[] {
  if (bundle.slug !== 'wiosenna' && bundle.slug !== 'pdl') return [];
  const played = drafts.filter((m) => m.stageKind !== 'bracket' && !m.bye && m.at !== null && m.games.length > 1 && !m.invented).sort((a, b) => a.at! - b.at!);
  if (played.length < 20) return [];
  const evening = 20 * HOUR;
  const base = (m: MatchDraft, at: number, over: Partial<MatchDraft>): MatchDraft => ({
    ...m, at, start: at, end: at + 2 * HOUR, scoreA: 1, scoreB: 1, winnerId: null, forfeit: false, forfeitTeamId: null, games: [], invented: true, replacesMatchId: null, ...over,
  } as MatchDraft);
  const late = played[Math.floor(played.length * 0.9)];
  // The replay: a real match late in the stage; the first try was two days earlier.
  const first = base(late, late.at! - 2 * DAY, { id: 'invented-replayed' });
  late.kind = 'rematch';
  late.replacesMatchId = first.id;
  // The showmatch: the best teams of two groups, on an evening after the stage's busy days.
  const other = played.find((m) => m.groupId !== late.groupId && m.a && m.a !== late.a);
  const day = Math.floor(late.at! / DAY) * DAY + evening - 2 * HOUR;
  if (!other) return [first];
  return [first, base(late, day + DAY, { id: 'invented-showmatch', kind: 'showmatch', a: late.a, b: other.a, groupId: null, matchday: late.matchday, bestOf: 3, scoreA: 2, scoreB: 1, winnerId: late.a })];
}
