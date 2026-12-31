// Przegląd before the first game: the best single games of every earlier edition, and what the newest of
// them left behind. The people are of other tournaments, so everything is sent with its name. Pure.

import { metric, type MetricKey } from '../metrics';
import type { Model, PlayerX } from '../model';
import { rankPlayers, topPerfs } from '../rank';
import { RECORD_METRICS } from '../records';
import { ROLES } from '../season';
import { short } from './leaders';

/** An earlier edition as it was played. */
export interface PastSeason { name: string; model: Model }
export interface PastPlayer { name: string; avatar: string | null }
export interface PastRecord { key: MetricKey; text: string; player: PastPlayer; team: string | null; hero: number; heroName: string; edition: string }
export interface PastView {
  records: PastRecord[];
  last: { name: string; games: number; teams: number; champion: string | null; best: { role: string; player: PastPlayer; points: number }[] };
}

/** The list has room for so many. */
const SHOWN = 9;
const whoIs = (p: PlayerX): PastPlayer => ({ name: p.name, avatar: p.avatar ?? null });

/** `seasons`: the newest first; `champion`: the name of the newest one's winner. Null without a game in any of them. */
export function pastView(seasons: readonly PastSeason[], champion: string | null, heroName: (id: number) => string): PastView | null {
  const played = seasons.filter((s) => s.model.games.length > 0);
  if (!played.length) return null;
  const records = RECORD_METRICS.slice(0, SHOWN).flatMap((key): PastRecord[] => {
    const value = metric(key).get;
    const all = played.flatMap(({ name, model }) => topPerfs(model, key, 1).map((p) => ({ p, name }))).filter((x) => x.p.player && value(x.p) > 0);
    // Of two equal results the newer edition's stands.
    const best = all.reduce<(typeof all)[number] | null>((top, x) => (top && value(top.p) >= value(x.p) ? top : x), null);
    return best ? [{ key, text: metric(key).fmt(value(best.p)), player: whoIs(best.p.player!), team: best.p.team?.name ?? null, hero: best.p.heroId, heroName: best.p.heroId ? heroName(best.p.heroId) : '', edition: best.name }] : [];
  });
  const [{ name, model }] = played;
  const scored = rankPlayers(model, 'score', 'avg');
  return {
    records,
    last: {
      name, champion, games: model.games.length, teams: model.teams.length,
      best: ROLES.flatMap((role) => { const r = scored.find((x) => x.player.role === role); return r ? [{ role, player: whoIs(r.player), points: short(r.value) }] : []; }),
    },
  };
}
