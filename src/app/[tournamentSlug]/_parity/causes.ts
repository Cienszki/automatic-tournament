// Test helper: why a difference between an old page and its new one is allowed. Each rule proves its
// cause from the captured documents or the owner's corrections; a difference no rule explains fails
// the parity test.

import { OWNER_CORRECTIONS } from '../../../../scripts/import/corrections';
import type { Difference } from './compare';
import { oldTime, type Data, type OldCapture } from './old-capture';
import { oldSchedulePage } from './old-schedule';

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const list = (x: unknown) => x as unknown[];
const approved = (r: Data) => ['approved', 'appeal_approved'].includes(r.status);

/** The allowed differences, in the words of the report. */
export const CAUSES = {
  tierOrder: 'the old page compared division ids with "elite", "challenger" and "adept", but the ids are generated, so its order by division never applied; the new page applies it',
  unsorted: 'the old page showed Letnia\'s collection in document id order; the new page orders every tournament by name',
  badge: 'the old card shows the badge only when the team document has a `division` name, which no team of the four tournaments has; the new page knows the group',
  rank: 'the old number was never shown (no badge); it ignored tie-breakers and shared places, the new one is the table\'s place (WP-13a)',
  noStoredForm: 'the old site never stored recent results for this tournament; the new page computes them from the matches (ADR-11)',
  ownerCorrection: 'owner correction applied by the import',
  renamed: 'the old card kept the team name of the day the match was made; the new page shows the team\'s name',
  playedTime: 'Letnia\'s old card showed when the result was entered and ordered by a default slot; the new page has the time the match was played (`dateTime`), as every other tournament\'s card',
  letniaPlayoffs: 'Letnia\'s old match documents lack `isPlayoff`, so its playoff matches had no badge; the new page knows the bracket',
  byTime: 'the old column kept the document id order (finished Swiss matches have no `completed_at`, league columns were not sorted); the new page orders by time',
  standinRequest: 'the old dialog read only the copy of approved requests on the match, which lacks this one; the new dialog reads the requests',
  unknownPlayer: 'the old dialog did not know the account ("Nieznany (ID: …)": a former member, a guest or a stand-in without a copy); the new one has the player',
  rosterName: 'the old dialog took the name of the global Steam profile, because roster documents keep no nickname; the new one uses the roster\'s name, as the teams page does',
  mmrByAccount: 'the old dialog matched MMR by nickname and missed players whose profile name differs from the roster\'s; the new one matches the account',
  rosterDocument: 'the team copy of the roster and the roster document have different MMR for the player; the import takes the document (SCHEMA.md 7.6), the old dialog read the copy',
  noHero: 'the old dialog printed "Hero 0" or "Hero null" for a game without hero data; the new one prints nothing',
  gameTeams: 'the game\'s documents name no team or the wrong one; the import placed the sides by the rosters (WP-33b), and the series score agrees',
} as const;
export type Cause = keyof typeof CAUSES;

const correctionOf = (capture: OldCapture, match: (c: (typeof OWNER_CORRECTIONS)[number]) => boolean) =>
  OWNER_CORRECTIONS.some((c) => (!('tournament' in c) || c.tournament === capture.slug) && match(c));

function teamCause(d: Difference, capture: OldCapture): Cause | null {
  const docs = capture.docs('teams');
  switch (d.kind) {
    case 'team order': {
      const names = new Map(docs.map((t) => [t.data.name as string, t]));
      if (capture.legacy) {
        const byName = docs.map((t) => t.data.name as string).sort(new Intl.Collator('pl').compare);
        return same(d.old, docs.map((t) => t.data.name)) && same(d.now, byName) ? 'unsorted' : null;
      }
      const tier = new Map(capture.docs('divisions').map((x) => [x.id, x.data.tier as number]));
      const tierOf = (name: unknown) => tier.get(names.get(name as string)!.data.divisionId) ?? 999;
      return capture.type === 'league' && same(d.now, [...list(d.old)].sort((a, b) => tierOf(a) - tierOf(b))) ? 'tierOrder' : null;
    }
    case 'team badge': return d.old === null && !docs.find((t) => t.id === d.id)!.data.division ? 'badge' : null;
    case 'team rank': return !docs.find((t) => t.id === d.id)!.data.division ? 'rank' : null;
    case 'team form': return list(d.old).length === 0 && !docs.find((t) => t.id === d.id)!.data.recentForm?.length ? 'noStoredForm' : null;
    case 'team players': {
      const gone = (list(d.old) as [string][]).filter(([name]) => !(list(d.now) as [string][]).some(([n]) => n === name));
      const kept = (list(d.old) as [string][]).filter((p) => !gone.includes(p));
      const left = gone.every(([name]) => correctionOf(capture, (c) => c.kind === 'member' && c.teamId === d.id && c.label.includes(name)));
      return gone.length && left && same(kept, d.now) ? 'ownerCorrection' : null;
    }
    default: return null;
  }
}

function scheduleCause(d: Difference, capture: OldCapture): Cause | null {
  const doc = capture.docs('matches').find((m) => m.id === d.id)?.data ?? {};
  switch (d.kind) {
    case 'match score':
      return correctionOf(capture, (c) => c.kind === 'match' && c.matchId === d.id && same([c.set.scoreA, c.set.scoreB], d.now)) ? 'ownerCorrection' : null;
    case 'match team names': {
      const current = [doc.teamA.id, doc.teamB.id].map((id) => capture.docs('teams').find((t) => t.id === id)?.data.name);
      return same(d.now, current) ? 'renamed' : null;
    }
    case 'match date':
      return capture.legacy && d.old === oldTime(doc.completed_at) && d.now === (oldTime(doc.dateTime) ?? oldTime(doc.scheduled_for)) ? 'playedTime' : null;
    case 'match playoff badge':
      return capture.legacy && doc.playoff_match_id && doc.isPlayoff === undefined && d.old === null && typeof d.now === 'string' ? 'letniaPlayoffs' : null;
    // The set keys and the matches as a whole are the same (no "schedule sets", "match missing" or "match added").
    case 'set content': return capture.legacy && same(list(d.now), playedColumns(capture)[Number(d.id)]) ? 'playedTime' : null;
    case 'set order': return capture.legacy ? null : orderCause(d, capture);
    default: return null;
  }
}

/** Letnia's shown matches by the time they were played, in fives, as "time,id". */
function playedColumns(capture: OldCapture): string[][] {
  const shown = oldSchedulePage(capture).flatMap((s) => s.cards).map((c) => {
    const { data } = capture.docs('matches').find((m) => m.id === c.id)!;
    return { id: c.id, at: oldTime(data.dateTime) ?? oldTime(data.scheduled_for) ?? 0 };
  }).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  return Array.from({ length: Math.ceil(shown.length / 5) }, (_, i) => shown.slice(i * 5, i * 5 + 5).map((c) => `${c.at},${c.id}`));
}

/** Both orders are given as "time,id" of each card. */
function orderCause(d: Difference, capture: OldCapture): Cause | null {
  const ids = (x: unknown) => (list(x) as string[]).map((s) => s.slice(s.indexOf(',') + 1));
  const finished = (id: string) => oldTime(capture.docs('matches').find((m) => m.id === id)!.data.completedAt) ?? 0;
  const at = (x: unknown) => (list(x) as string[]).map((s) => Number(s.split(',')[0]));
  const documentOrder = same(ids(d.old), [...ids(d.old)].sort());
  const now = capture.type === 'swiss' ? ids(d.now).map(finished) : at(d.now);
  return documentOrder && now.every((t, i) => i === 0 || now[i - 1] <= t) ? 'byTime' : null;
}

function dialogCause(d: Difference, capture: OldCapture): Cause | null {
  switch (d.kind) {
    case 'dialog length':
      return correctionOf(capture, (c) => c.kind === 'match' && c.matchId === d.id && c.set.bestOf === d.now) ? 'ownerCorrection' : null;
    case 'dialog games':
    case 'game order': {
      const gone = (list(d.old) as string[]).filter((g) => !list(d.now).includes(g));
      const moved = gone.every((g) => correctionOf(capture, (c) => c.kind === 'game' && c.notMatchId === d.id && String(c.dotaMatchId) === g));
      return gone.length && moved && same((list(d.old) as string[]).filter((g) => !gone.includes(g)), d.now) ? 'ownerCorrection' : null;
    }
    case 'dialog stand-ins': return standinCause(d, capture);
    case 'game lines': return linesCause(d, capture);
    case 'game winner': return winnerCause(d, capture);
    case 'game player name': return nameCause(d, capture);
    case 'game player role': return d.old === 'unknown' && d.now === 'standin' && requestsOf(d, capture).length ? 'standinRequest' : null;
    case 'game player replaced': return d.old === null && requestsOf(d, capture).some((r) => r.replaces.includes(d.now as string)) ? 'standinRequest' : null;
    case 'game player MMR':
      if (d.old === null) return rosterValues(capture, d, 'mmr').includes(d.now) ? 'mmrByAccount' : null;
      return rosterValues(capture, d, 'mmr', 'copy').includes(d.old) && rosterValues(capture, d, 'mmr', 'document').includes(d.now) ? 'rosterDocument' : null;
    default: return null;
  }
}

const STEAM_BASE = BigInt('76561197960265728');
const steam64 = (x: unknown) => (/^\d{17}$/.test(String(x ?? '')) ? String(x) : /^\d{1,10}$/.test(String(x ?? '')) ? String(BigInt(String(x)) + STEAM_BASE) : null);
const accountOf = (data: Data) => [data.steamId64, data.steamId, data.steamId32, data.standinSteamId32].map(steam64).find(Boolean)
  ?? /\/profiles\/(\d{17})/.exec(String(data.standinSteamProfileUrl ?? data.steamProfileUrl ?? ''))?.[1] ?? null;
const nicknameOfMember = (capture: OldCapture, id: string) => capture.docs('teams.players').find((p) => p.id === id)?.data.nickname as string | undefined;

/** The approved stand-in requests of the match for one account, the owner's included: who they say is replaced. */
function requestsOf(d: Difference, capture: OldCapture): { replaces: string[] }[] {
  const pool = new Map(capture.docs('standins').map((s) => [s.id, accountOf(s.data)]));
  const captured = capture.docs('standinRequests').filter((r) => r.data.matchId === d.id && approved(r.data)).flatMap(({ id, data: r }) => {
    const copy = capture.docs('matches').find((m) => m.id === d.id)?.data.approvedStandins?.[id] as Data | undefined;
    // Letnia's requests list members of the stand-in pool and the players who cannot play.
    const accounts = [accountOf(r), copy ? accountOf(copy) : null, ...(r.requestedStandins ?? []).map((x: string) => pool.get(x) ?? null)];
    if (!accounts.includes(d.player!)) return [];
    return [{ replaces: [r.replacedPlayerNickname, ...(r.unavailablePlayers ?? []).map((x: string) => nicknameOfMember(capture, x))].filter(Boolean) as string[] }];
  });
  const owner = OWNER_CORRECTIONS.flatMap((c) => (c.kind === 'standin' && c.tournament === capture.slug && c.matchId === d.id && c.steamId64 === d.player
    ? [{ replaces: [nicknameOfMember(capture, c.replacedMemberId ?? '') ?? ''] }] : []));
  return [...captured, ...owner];
}

/** Every nickname the capture has for an account: rosters, requests, the stand-in pool, global profiles, and the owner's names. */
function knownNames(capture: OldCapture, player: string): unknown[] {
  const copies = capture.docs('matches').flatMap((m) => Object.values((m.data.approvedStandins ?? {}) as Record<string, Data>));
  return [
    ...capture.docs('teams.players').filter((p) => p.id === player || accountOf(p.data) === player).flatMap((p) => [p.data.nickname, p.data.personaname]),
    ...[...capture.docs('teams').map((t) => t.data), ...capture.otherTeams].flatMap((t) => Object.entries((t.roster ?? {}) as Record<string, Data>)).filter(([id]) => id === player).map(([, p]) => p.nickname),
    ...capture.docs('standinRequests').filter((r) => accountOf(r.data) === player).map((r) => r.data.standinNickname),
    ...copies.filter((c) => accountOf(c) === player).map((c) => c.nickname),
    ...capture.docs('standins').filter((s) => accountOf(s.data) === player).map((s) => s.data.nickname),
    ...capture.globalPlayers.filter((p) => p.id === player).flatMap((p) => [p.data.nickname, p.data.personaname]),
    ...OWNER_CORRECTIONS.flatMap((c) => ((c.kind === 'player' || c.kind === 'standin') && c.steamId64 === player ? [c.nickname] : [])),
  ].filter(Boolean);
}

function standinCause(d: Difference, capture: OldCapture): Cause | null {
  const nickname = (line: unknown) => (line as string).split('|')[1];
  const added = list(d.now).filter((x) => !list(d.old).includes(x)).map(nickname);
  const gone = list(d.old).filter((x) => !list(d.now).includes(x)).map(nickname);
  const byOwner = (name: string) => correctionOf(capture, (c) => c.kind === 'standin' && c.matchId === d.id && c.nickname === name);
  const renamedByOwner = (name: string) => correctionOf(capture, (c) => c.kind === 'player' && !!c.aliases?.includes(name));
  if (gone.length) return gone.every(renamedByOwner) && added.every(byOwner) ? 'ownerCorrection' : null;
  if (added.every(byOwner)) return 'ownerCorrection';
  const requests = capture.docs('standinRequests').filter((r) => r.data.matchId === d.id && approved(r.data)).map((r) => r.data);
  const pool = new Map(capture.docs('standins').map((s) => [s.id, s.data.nickname as string]));
  const requested = new Set(requests.flatMap((r) => [r.standinNickname, ...(r.standinIds ?? r.standins ?? r.standinPlayerIds ?? []).map((id: string) => pool.get(id))]));
  // Letnia's requests name stand-ins of the pool; their ids may be under any key of the request.
  const inPool = (name: string) => requests.some((r) => [...pool].some(([id, n]) => n === name && JSON.stringify(r).includes(id)));
  return added.every((name) => requested.has(name) || inPool(name)) ? 'standinRequest' : null;
}

interface Line { hero: string | null; line: string; perMinute: string | null }

function linesCause(d: Difference, capture: OldCapture): Cause | null {
  const parse = (x: unknown) => (list(x) as string[]).map((s) => JSON.parse(s) as Line);
  const withoutHero = (l: Line) => ({ ...l, hero: /^Hero (0|null|undefined)$/.test(l.hero ?? '') ? null : l.hero });
  if (same(parse(d.old).map(withoutHero).map((x) => JSON.stringify(x)).sort(), parse(d.now).map((x) => JSON.stringify(x)).sort())) return 'noHero';
  // The sides were placed by the import: every line of the new dialog is a captured performance of the match.
  // That they are all there is compared too ("game players captured").
  const captured = capture.docs('matches.games.performances').filter((p) => p.path.includes(`matches/${d.id}/`)).map((p) => `${p.data.kills}/${p.data.deaths}/${p.data.assists}`);
  const [before, after] = [parse(d.old), parse(d.now)].map((lines) => lines.map((l) => l.line));
  const keepsAll = before.every((l) => after.includes(l));
  return capture.legacy && after.length > before.length && keepsAll && after.every((l) => captured.includes(l)) ? 'gameTeams' : null;
}

/** The winner follows the series score of the match document. */
function winnerCause(d: Difference, capture: OldCapture): Cause | null {
  const doc = capture.docs('matches').find((m) => m.id === d.id)!.data;
  const score = d.now === 'a' ? [doc.teamA.score, doc.teamB.score] : [doc.teamB.score, doc.teamA.score];
  return score[0] > 0 && score[1] === 0 ? 'gameTeams' : null;
}

function nameCause(d: Difference, capture: OldCapture): Cause | null {
  if (d.old === null) return knownNames(capture, d.player!).includes(d.now) ? 'unknownPlayer' : null;
  if (correctionOf(capture, (c) => c.kind === 'player' && c.nickname === d.now && !!c.aliases?.includes(d.old as string))) return 'ownerCorrection';
  return rosterValues(capture, d, 'nickname').includes(d.now) ? 'rosterName' : null;
}

/** A field of the player's roster entries on the match's two teams: the copy on the team, the roster document, or both. */
function rosterValues(capture: OldCapture, d: Difference, field: string, source: 'copy' | 'document' | 'both' = 'both'): unknown[] {
  const doc = capture.docs('matches').find((m) => m.id === d.id)!.data;
  const isPlayer = (id: string, data: Data) => [id, data.steamId64, data.steamId].some((x) => String(x ?? '') === d.player);
  return [doc.teamA.id, doc.teamB.id].flatMap((id) => [
    ...(source === 'document' ? [] : Object.entries((capture.docs('teams').find((t) => t.id === id)?.data.roster ?? {}) as Record<string, Data>)),
    ...(source === 'copy' ? [] : capture.docs('teams.players').filter((p) => p.parent === id).map((p) => [p.id, p.data] as [string, Data])),
  ]).filter(([id, data]) => isPlayer(id, data)).map(([, data]) => data[field]);
}

/** Why the difference is allowed, or null. */
export const causeOf = (d: Difference, capture: OldCapture): Cause | null =>
  teamCause(d, capture) ?? scheduleCause(d, capture) ?? dialogCause(d, capture);
