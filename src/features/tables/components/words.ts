// Times and small numbers of the tables in words. Pure.

import type { SeasonMatch } from '@/features/schedule';
import { formatDate, formatDay, type DateContext } from '@/platform/format';

type Translate = (key: string, values?: Record<string, string | number>) => string;

/** "czw 29 paź": Intl's short Polish weekday ends with a dot no line here keeps. */
export const dayWords = (at: number, dates: DateContext): string => `${formatDate(at, 'weekdayShort', dates).replace(/\.$/, '')} ${formatDay(at, 'short', dates)}`;
/** "czw 29 paź, 20:00". */
export const momentWords = (at: number, dates: DateContext): string => `${dayWords(at, dates)}, ${formatDate(at, 'time', dates)}`;

/** The last day for a match without a time ("do 15 lip"); nothing where the organizer set none. `t`: the schedule's words. */
export const untilText = (t: Translate, m: SeasonMatch, dates: DateContext): string => (m.deadline ? t('until', { date: formatDay(m.deadline, 'short', dates) }) : '');

/** A difference with its sign: "+4", "−2", "0". */
export const signed = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
