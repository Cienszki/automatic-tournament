// FIXTURE: what a team's members see about their next match and nothing in the database holds: the
// lobby the bot opens on match day, and whether both captains have confirmed the time. The same
// on every visit.

import type { SeasonMatch } from '../season/cut';
import { DAY, HOUR, dayKey } from '../season/time';

const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Both captains have confirmed the time: always within two days of it, otherwise for two in three matches. */
export function timeConfirmed(m: Pick<SeasonMatch, 'id' | 'at'>, now: number): boolean {
  if (m.at === null) return false;
  return m.at - now < 2 * DAY || hash(m.id) % 3 !== 0;
}

export interface Lobby { name: string; password: string; opens: number }

/** The lobby, from match day on (the bot creates it 30 minutes before the start); null before. */
export function lobbyOf(m: Pick<SeasonMatch, 'id' | 'at' | 'status'>, tags: [string, string], now: number, zone: string): Lobby | null {
  if (m.at === null || m.status === 'done') return null;
  if (m.status !== 'live' && dayKey(m.at, zone) !== dayKey(now, zone)) return null;
  const words = ['ancient', 'roshan', 'tormentor', 'glimmer', 'aegis', 'shrine', 'outpost', 'lotus'];
  const h = hash(m.id);
  return { name: `${tags[0]} vs ${tags[1]}`, password: `${words[h % words.length]}${(h % 90) + 10}`, opens: m.at - HOUR / 2 };
}
