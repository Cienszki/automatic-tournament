// Test helper: a match in words, as CONVENTIONS.md section 13 asks (tournament, stage and round, the
// teams, the date, the score; the id last).

import type { OldCapture } from './old-capture';
import type { OldCard } from './old-schedule';

const NAMES: Record<string, string> = { letnia: 'Letnia Batalia', pdl: 'PDL S1', 'pdl-s2': 'PDL S2', wiosenna: 'Wiosenna Furia' };
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Warsaw' });

export function describeMatch(capture: OldCapture, card: OldCard): string {
  const { data } = card;
  const groups = [...capture.docs('divisions'), ...capture.docs('groups')];
  const group = groups.find((g) => g.id === (data.divisionId ?? data.group_id))?.data.name;
  const bracket = data.playoff_match_id || data.playoff_bracket_type || data.isPlayoff;
  const stage = bracket ? `playoffs ${data.playoffCode ?? [data.playoff_bracket_type, data.playoff_round && `round ${data.playoff_round}`].filter(Boolean).join(' ')}`
    : [group, data.matchday ? `matchday ${data.matchday}` : null].filter(Boolean).join(', ');
  const date = card.at === null ? 'no date' : day.format(card.at);
  const score = card.score ? `, ${card.score[0]}:${card.score[1]}` : '';
  return `${NAMES[capture.slug] ?? capture.slug}, ${stage}, ${date}, ${card.names[0].trim()} vs ${card.names[1].trim()}${score} (match ${card.id})`;
}
