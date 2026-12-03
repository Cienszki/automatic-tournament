// Test helper: what the old match dialog showed for a match of the schedule, ported from
// ce108a7:src/components/divisions/MatchDetailModal.tsx, src/lib/match-players-action.ts and
// src/lib/team-players-loader.ts.

import { getHeroName } from '@/lib/hero-mapping';
import type { Data, OldCapture } from './old-capture';
import type { OldCard } from './old-schedule';

export interface OldPlayer {
  name: string | null;
  role: 'registered' | 'standin' | 'unknown';
  replaces: string | null;
  mmr: number | null;
  hero: string;
  line: string;
  /** "gpm/xpm", or null when the dialog left it out. */
  perMinute: string | null;
}

export interface OldGame { id: string; forfeit: boolean; duration: number; winnerIsA: boolean; a: OldPlayer[]; b: OldPlayer[]; /** K/D/A of every captured performance, sorted. */ captured: string[] }

export interface OldDialog {
  bestOf: number;
  penalties: { teamId: string; level: number; games: number[]; reason: string | null }[];
  games: OldGame[];
  rosters: { a: { name: string; role: string; mmr: number | null; standins: string[] }[]; b: { name: string; role: string; mmr: number | null; standins: string[] }[] } | null;
  standins: { teamId: string; nickname: string; replaces: string | null; games: number[] }[];
  /** Names; the main caster first. */
  casters: string[];
}

const STEAM_BASE = BigInt('76561197960265728');
interface Who { nickname: string; role: 'registered' | 'standin'; replaces: string | null }

function players(capture: OldCapture, teamId: string) {
  return capture.docs('teams.players').filter((p) => p.parent === teamId);
}

/** getMatchPlayersData: who each performance's player id is. */
function matchPlayers(capture: OldCapture, match: { id: string; data: Data }, teamIds: string[]): Map<string, Who> {
  const result = new Map<string, Who>();
  const steam64s: string[] = [];
  for (const teamId of teamIds) {
    for (const { id, data } of players(capture, teamId)) {
      const entry: Who = { nickname: data.nickname || 'Unknown', role: 'registered', replaces: null };
      const long = [data.steamId64, data.steamId].map((x) => String(x ?? '')).find((x) => x.length > 10);
      const computed = long ? String(BigInt(long) - STEAM_BASE) : '';
      const normalized = data.steamId32 ? String(data.steamId32) : computed;
      for (const key of new Set([normalized, computed])) if (key) { result.set(key, entry); result.set(`unknown_${key}`, entry); }
      for (const x of [data.steamId64, data.steamId]) if (x && String(x).length > 10) result.set(String(x), entry);
      if (normalized && !data.steamId64 && !data.steamId) result.set(String(BigInt(normalized) + STEAM_BASE), entry);
      result.set(id, entry);
      if (data.id) result.set(data.id, entry);
      const sid = String(data.steamId || data.steamId64 || '');
      if (sid.length > 10) steam64s.push(sid);
    }
  }
  const addStandin = (steam32: string, entry: Who, docId?: string) => {
    result.set(steam32, entry);
    result.set(`unknown_${steam32}`, entry);
    result.set(String(BigInt(steam32) + STEAM_BASE), entry);
    if (docId) result.set(docId, entry);
  };
  for (const info of Object.values((match.data.standinInfo ?? {}) as Record<string, Data>)) {
    for (const standinId of info.standins ?? []) {
      const doc = capture.docs('standins').find((s) => s.id === standinId);
      if (doc?.data.steamId32) addStandin(String(doc.data.steamId32), { nickname: doc.data.nickname || 'Standin', role: 'standin', replaces: null });
    }
  }
  for (const e of Object.values((match.data.approvedStandins ?? {}) as Record<string, Data>)) {
    if (e.steamId32 && e.nickname && e.teamId) addStandin(String(e.steamId32), { nickname: e.nickname, role: 'standin', replaces: e.replacedPlayerNickname ?? null }, e.playerDocId);
  }
  for (const { data: r } of capture.docs('standinRequests').filter((d) => d.data.matchId === match.id)) {
    if (!['approved', 'appeal_approved'].includes(r.status) || !r.standinNickname || !r.teamId) continue;
    // extractSteamIdFromUrl refused another host. A vanity link was resolved over the network; the test
    // has none, so such a request is left to the copy above.
    const url = String(r.standinSteamProfileUrl ?? '');
    const id = url.includes('steamcommunity.com') ? /\/profiles\/(\d{17})/.exec(url)?.[1] : undefined;
    if (id) addStandin(String(BigInt(id) - STEAM_BASE), { nickname: r.standinNickname, role: 'standin', replaces: r.replacedPlayerNickname ?? null });
  }
  for (const { id, data } of capture.globalPlayers.filter((p) => steam64s.includes(p.id))) {
    if (data.steamId32 && (!result.get(String(data.steamId32)) || result.get(String(data.steamId32))!.nickname === 'Unknown')) {
      const old = result.get(String(data.steamId32));
      const merged: Who = { nickname: data.nickname, role: old?.role ?? 'registered', replaces: old?.replaces ?? null };
      result.set(String(data.steamId32), merged);
      result.set(`unknown_${data.steamId32}`, merged);
    }
    const old = result.get(id);
    if (!old || old.nickname === 'Unknown') result.set(id, { nickname: data.nickname, role: old?.role ?? 'registered', replaces: null });
  }
  return result;
}

const ROLE_ORDER = ['Carry', 'Mid', 'Offlane', 'Soft Support', 'Hard Support'];
const roleRank = (role: string) => (ROLE_ORDER.indexOf(role) === -1 ? 99 : ROLE_ORDER.indexOf(role));

/** loadTeamPlayersForDisplay, sorted as the dialog sorted it. */
function displayPlayers(capture: OldCapture, teamId: string): { id: string; nickname: string; role: string; mmr: number | null }[] {
  const team = capture.docs('teams').find((x) => x.id === teamId)?.data ?? {};
  const map = team.roster as Record<string, Data> | undefined;
  const list = map && Object.keys(map).length
    ? Object.entries(map).map(([id, p]) => ({ id, nickname: p.nickname || '?', role: p.role || '', mmr: p.mmr || null }))
    : players(capture, teamId).map(({ id, data }) => ({ id, nickname: data.nickname || '?', role: data.role || '', mmr: data.mmr || null }));
  return list.sort((a, b) => roleRank(a.role) - roleRank(b.role));
}

function games(capture: OldCapture, card: OldCard, who: Map<string, Who>): OldGame[] {
  const mmr = new Map<string, number>();
  for (const id of card.teams) for (const p of displayPlayers(capture, id)) if (p.nickname && p.mmr) mmr.set(p.nickname.toLowerCase(), p.mmr);
  const performances = capture.docs('matches.games.performances');
  return capture.docs('matches.games').filter((g) => g.parent === card.id)
    .sort((a, b) => (a.data.start_time || 0) - (b.data.start_time || 0))
    .map(({ id, data }) => {
      const side = (teamId: string): OldPlayer[] => performances
        .filter((p) => p.path.includes(`matches/${card.id}/games/${id}/`) && p.data.teamId === teamId)
        .map((p) => p.data)
        .sort((a, b) => b.kills + b.assists - (a.kills + a.assists))
        .slice(0, 5)
        .map((p) => {
          const known = who.get(p.playerId);
          return {
            name: known?.nickname ?? null, role: known?.role ?? 'unknown', replaces: known?.role === 'standin' ? known.replaces : null,
            mmr: known ? mmr.get(known.nickname.toLowerCase()) ?? null : null, hero: getHeroName(p.heroId),
            line: `${p.kills}/${p.deaths}/${p.assists}`, perMinute: p.gpm > 0 ? `${p.gpm}/${p.xpm}` : null,
          };
        });
      const winner = data.radiant_win ? data.radiant_team?.id : data.dire_team?.id;
      const forfeit = data.is_forfeit || false;
      return {
        id, forfeit, duration: data.duration || 0, winnerIsA: winner === card.teams[0],
        a: forfeit ? [] : side(card.teams[0]), b: forfeit ? [] : side(card.teams[1]),
        captured: performances.filter((p) => p.path.includes(`matches/${card.id}/games/${id}/`)).map(({ data: p }) => `${p.kills}/${p.deaths}/${p.assists}`).sort(),
      };
    });
}

/**
 * `asScoped`: read Letnia's documents where they are. The old dialog looked for them under
 * `tournaments/letnia/...`, where there are none, and so showed no games of Letnia at all.
 */
export function oldDialog(capture: OldCapture, card: OldCard, { asScoped = false } = {}): OldDialog {
  const match = capture.docs('matches').find((m) => m.id === card.id)!;
  const reads = !capture.legacy || asScoped;
  const finished = card.status === 'completed';
  const who = reads ? matchPlayers(capture, match, card.teams) : new Map<string, Who>();
  const approved = Object.values((match.data.approvedStandins ?? {}) as Record<string, Data>);
  const roster = (teamId: string) => displayPlayers(capture, teamId).map((p) => ({
    name: p.nickname, role: p.role, mmr: p.mmr,
    standins: approved.filter((e) => e.teamId === teamId && e.replacedPlayerId === p.id).map((e) => e.nickname as string),
  }));
  const casters = (match.data.casters ?? []) as Data[];
  const main = casters.find((c) => c.main) ?? casters[0];
  return {
    bestOf: card.data.bestOf || Number(String(card.data.series_format ?? '2').replace(/\D/g, '')),
    penalties: ((match.data.draftPenalties ?? []) as Data[]).map((p) => ({ teamId: p.teamId, level: p.level, games: p.games ?? [], reason: p.reason || null })),
    games: finished && reads ? games(capture, card, who) : [],
    rosters: finished ? null : { a: roster(card.teams[0]), b: roster(card.teams[1]) },
    standins: finished ? approved.map((e) => ({ teamId: e.teamId, nickname: e.nickname, replaces: e.replacedPlayerNickname ?? null, games: e.gameNumbers ?? [] })) : [],
    casters: finished || !main ? [] : [main, ...casters.filter((c) => c !== main)].map((c) => c.name),
  };
}
