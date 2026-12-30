// The schedule in words, for the server's pages: the names of steps, sides and matches, and dates in
// the tournament's language and zone. `t` is the `schedule` namespace's translator, `r` the
// `rounds` one's. Pure.

import { comesFrom, roundName, type RoundTranslator } from '@/features/formats';
import { formatDate, formatDay, formatDays, type DateContext } from '@/platform/format';
import type { TeamRow } from './rows';
import { isReplayed, type Season, type SeasonMatch, type Side } from './season';
import type { Step, StepName } from './steps';

export type Translator = (key: string, values?: Record<string, string | number>) => string;
export interface Words { t: Translator; r: RoundTranslator }

/** "Runda 2", "Kolejka 3", "22–26 cze" (`long`: "22–26 czerwca"). */
export function stepName(t: Translator, name: StepName, dates: DateContext, length: 'short' | 'long' = 'short'): string {
  if (name.kind === 'days') return formatDays(name.from, name.to, length, dates);
  return name.kind === 'lan' ? t('steps.lan') : t(`steps.${name.kind}`, { n: name.n });
}

/** "czw", "czwartek": Intl's short Polish weekday ends with a dot no line of the schedule keeps. */
export const weekday = (at: number, dates: DateContext, length: 'short' | 'long' = 'short'): string =>
  formatDate(at, length === 'short' ? 'weekdayShort' : 'weekdayLong', dates).replace(/\.$/, '');

/** How a day is written: "29.10" in the lists of Terminarz, "29 paź" where a date stands alone. */
export type DayStyle = 'numeric' | 'named';

/** "czw 29.10", `named`: "czw 29 paź". */
export const dayWords = (at: number, dates: DateContext, style: DayStyle = 'numeric'): string =>
  `${weekday(at, dates)} ${style === 'named' ? formatDay(at, 'short', dates) : formatDate(at, 'dayNumeric', dates)}`;
export const timeWords = (at: number, dates: DateContext): string => formatDate(at, 'time', dates);
/** "czw 29.10, 20:00", `named`: "czw 29 paź, 20:00". */
export const momentWords = (at: number, dates: DateContext, style: DayStyle = 'numeric'): string => `${dayWords(at, dates, style)}, ${timeWords(at, dates)}`;
/** "czwartek 29 października". */
export const longDay = (at: number, dates: DateContext): string => `${weekday(at, dates, 'long')} ${formatDay(at, 'long', dates)}`;

/** The day by which a match without a time must be played, or that its time is still to be set. */
export const untilWords = (t: Translator, m: SeasonMatch, dates: DateContext): string =>
  (m.deadline ? t('until', { date: formatDay(m.deadline, 'short', dates) }) : t('toBeSet'));

/** Rounds of which a tournament has several matches at once, told apart by a number. */
const NUMBERED = new Set(['semifinal', 'quarterfinal', 'eighthfinal']);

/** " 2" for the second semifinal, as in its address (`semifinal-2`); nothing where a round's name is enough. */
function numberWords(season: Season, m: SeasonMatch | undefined): string {
  if (!m?.bracket || m.bracket.name || !NUMBERED.has(m.bracket.kind)) return '';
  const round = season.matches.filter((x) => x.bracket?.key === m.bracket!.key && x.stageId === m.stageId && x.side === m.side)
    .sort((x, y) => x.position - y.position || (x.id < y.id ? -1 : 1));
  return round.length > 1 ? ` ${round.findIndex((x) => x.id === m.id) + 1}` : '';
}

export interface SideWords { team: TeamRow | null; text: string }

/** A side's team, or where it comes from ("Zwycięzca półfinału", `numbered`: "Zwycięzca półfinału 2"), or that nobody knows yet. */
export function sideWords({ t, r }: Words, season: Season, m: SeasonMatch, side: Side, numbered = false): SideWords {
  const team = season.teams.get(m[side] ?? '') ?? null;
  if (team) return { team, text: team.name };
  if (m.status === 'bye') return { team: null, text: t('bye') };
  const feeder = m.feeders[side];
  const from = feeder ? season.byId.get(feeder.matchId) : undefined;
  const round = from?.bracket;
  return { team: null, text: feeder && round ? comesFrom(r, round, feeder.result) + (numbered ? numberWords(season, from) : '') : t('toBeDecided') };
}

/** What is unusual about a match: an extra match, a replay, a showmatch, a result played again. */
export function kindWords(t: Translator, m: SeasonMatch): string | null {
  if (isReplayed(m)) return t('kinds.replayed');
  return m.kind === 'regular' || m.kind === 'other' ? null : t(`kinds.${m.kind}`);
}

/** A match's playoff round or group; null when the page's own step already says it (a Swiss round). */
export function stageWords({ r }: Words, season: Season, m: SeasonMatch): string | null {
  if (m.bracket) return roundName(r, m.bracket);
  if (season.format === 'swiss' || m.kind === 'showmatch' || season.groups.length < 2) return null;
  return season.groups.find((g) => g.id === m.groupId)?.name ?? null;
}

/** "Meld z Zaskoczenia – Ja w sprawie pumy", or what is known of its sides. */
export const matchTitle = (words: Words, season: Season, m: SeasonMatch): string =>
  `${sideWords(words, season, m, 'a', true).text} – ${sideWords(words, season, m, 'b', true).text}`;

/** Where a match stands, out of any step: "Grupa A", "Runda 3", "Elite, Kolejka 2", "Półfinał". */
export function matchContext(words: Words, season: Season, m: SeasonMatch, steps: readonly Step[]): string {
  if (m.bracket) return roundName(words.r, m.bracket) + numberWords(season, m);
  const step = season.format === 'mmr-limited' ? null : steps.find((s) => s.ids.includes(m.id));
  return [stageWords(words, season, m), step ? stepName(words.t, step.name, season) : null].filter(Boolean).join(', ');
}
