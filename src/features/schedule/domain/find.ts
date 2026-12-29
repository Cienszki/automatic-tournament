// The matches and the steps of the schedule as the search finds them, in words. Pure.

import type { SearchSource } from '@/features/site';
import { matchContext, momentWords, stepName, type Words } from './words';
import type { ScheduleView } from './view';

/** `season`: whether anything was played yet (then the statistics can be found too). */
export function scheduleToFind({ season, steps }: ScheduleView, words: Words): Pick<SearchSource, 'matches' | 'steps'> & { played: boolean } {
  const legs = (group: (typeof steps)[number]['group']) => (group.kind === 'leg' ? `${words.t('steps.round', { n: group.n })}, ` : '');
  return {
    played: season.matches.some((m) => m.status === 'done'),
    matches: season.matches.filter((m) => m.status !== 'bye').map((m) => ({
      id: m.slug, teamA: m.a, teamB: m.b,
      sub: [m.scoreA === null ? null : `${m.scoreA}:${m.scoreB}`, m.at === null ? null : momentWords(m.at, season), matchContext(words, season, m, steps)].filter(Boolean).join(', '),
    })),
    steps: steps.map((s) => ({ place: { kind: 'schedule', step: s.key }, title: `${legs(s.group)}${stepName(words.t, s.name, season, 'long')}`, sub: '' })),
  };
}
