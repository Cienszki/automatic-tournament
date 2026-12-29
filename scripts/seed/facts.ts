// The facts the page rows need (NAVIGATION.md section 13), each a seed option: a proposed new
// time, an undated match with a deadline, stand-ins, tiebreak, showmatch, rematch (with the match
// it replays), walkover, casters, draft penalties, sign-ups full, a LAN bracket before its teams
// are known, prizes, Pick'em, Fantasy, the card game, a previous edition.
//
//   buildSeed({ now, facts: ['walkover', 'casters'] })   or   facts: FACTS (all of them)
//
// Each fact goes into the first seed tournament, in its phase, where it makes sense, and says
// where it went (`world.facts`, printed by db:seed). One that has no place in the tournaments and
// phases asked for is reported as not placed, with what it needs. Facts use the tournament's own
// random source only when they are asked for, so the seed without facts is unchanged.

import type { PrizeRule } from '../../src/features/content';
import { SEED_ADMIN_USER_ID, aPlayer, aUser, fakeSteamId, type MatchRow, type PrizeRow } from './builders';
import type { TournamentDraft } from './draft';
import { singleElimination } from './formats';
import type { Phase } from './tournaments/phase';
import type { FactNote, SeedWorld } from './world';

export const FACTS = [
  'reschedule', 'undated', 'standin', 'tiebreak', 'showmatch', 'rematch', 'walkover', 'casters', 'penalties',
  'signups-full', 'lan-bracket', 'prizes', 'pickem', 'fantasy', 'cards', 'previous-edition',
] as const;
export type Fact = (typeof FACTS)[number];
export const isFact = (value: string): value is Fact => (FACTS as readonly string[]).includes(value);

/** Where each fact goes: tournaments in order of preference. */
const HOSTS: Record<Fact, readonly string[]> = {
  reschedule: ['seed-liga', 'seed-mmr', 'seed-grupy'],
  undated: ['seed-mmr', 'seed-liga'],
  standin: ['seed-liga', 'seed-grupy', 'seed-mmr'],
  tiebreak: ['seed-grupy', 'seed-mmr'],
  showmatch: ['seed-grupy', 'seed-mmr', 'seed-liga'],
  rematch: ['seed-liga', 'seed-grupy', 'seed-mmr'],
  walkover: ['seed-liga', 'seed-mmr', 'seed-grupy'],
  casters: ['seed-mmr', 'seed-liga', 'seed-grupy', 'seed-swiss', 'seed-lan'],
  penalties: ['seed-liga', 'seed-grupy', 'seed-mmr'],
  'signups-full': ['seed-lan', 'seed-swiss'],
  'lan-bracket': ['seed-lan'],
  prizes: ['seed-grupy', 'seed-mmr'],
  pickem: ['seed-grupy', 'seed-mmr', 'seed-liga'],
  fantasy: ['seed-liga', 'seed-mmr'],
  cards: ['seed-lan', 'seed-swiss'],
  'previous-edition': ['seed-liga'],
};

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** The sentence db:seed prints when a fact found no place. */
const NEEDS: Record<Fact, string> = {
  reschedule: 'a match still to be played', undated: 'a match still to be played', standin: 'a played match and one to be played',
  tiebreak: 'a group stage that is over (seed-grupy at playoffs or finished)', showmatch: 'drawn groups', rematch: 'a played match',
  walkover: 'a played match', casters: 'a match still to be played', penalties: 'a played match',
  'signups-full': 'seed-lan or seed-swiss', 'lan-bracket': 'seed-lan before it is finished', prizes: 'seed-grupy or seed-mmr',
  pickem: 'seed-grupy, seed-mmr or seed-liga', fantasy: 'seed-liga or seed-mmr', cards: 'seed-lan or seed-swiss',
  'previous-edition': 'seed-liga',
};

export interface FactContext {
  draft: TournamentDraft;
  phase: Phase;
  now: Date;
}

const byId = (a: MatchRow, b: MatchRow) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const teamName = (w: SeedWorld, id: string | null | undefined) => w.teams.find((t) => t.id === id)?.name ?? 'TBD';
const label = (w: SeedWorld, m: MatchRow) => `${teamName(w, m.teamAId)} - ${teamName(w, m.teamBId)} (${m.id})`;

function upcoming(w: SeedWorld, now: Date): MatchRow[] {
  return w.matches.filter((m) => m.status === 'scheduled' && m.teamAId && m.teamBId && m.scheduledAt && m.scheduledAt > now && m.kind !== 'showmatch').sort(byId);
}
function played(w: SeedWorld): MatchRow[] {
  return w.matches.filter((m) => m.status === 'completed' && (m.kind ?? 'regular') === 'regular' && m.winnerTeamId && !m.forfeitTeamId && !m.draftPenalties?.length)
    .filter((m) => !w.matches.some((x) => x.replacesMatchId === m.id)).sort(byId);
}
const captainOf = (w: SeedWorld, teamId: string) => w.teams.find((t) => t.id === teamId)?.captainUserId ?? null;

type Apply = (c: FactContext) => string | null;

const APPLY: Record<Exclude<Fact, 'previous-edition'>, Apply> = {
  reschedule({ draft, now }) {
    const w = draft.world;
    const m = upcoming(w, now).find((x) => x.scheduleState === 'confirmed' && !w.rescheduleRequests.some((r) => r.matchId === x.id));
    if (!m) return null;
    w.rescheduleRequests.push({
      tournamentId: draft.id, id: `${m.id}-reschedule`, matchId: m.id, teamId: m.teamAId!, requestedBy: captainOf(w, m.teamAId!),
      originalAt: m.scheduledAt, proposedAt: new Date(m.scheduledAt!.getTime() + DAY), status: 'pending', createdAt: new Date(now.getTime() - 6 * HOUR),
    });
    m.scheduleState = 'proposed';
    return `${label(w, m)}: a new time proposed, a day later`;
  },

  undated({ draft, now }) {
    const w = draft.world;
    const m = upcoming(w, now).filter((x) => !w.rescheduleRequests.some((r) => r.matchId === x.id)).at(-1);
    if (!m) return null;
    const deadline = m.deadlineAt ?? new Date(m.scheduledAt!.getTime() + 3 * DAY);
    Object.assign(m, { scheduledAt: null, scheduleState: 'unscheduled', schedulingMethod: 'captain', deadlineAt: deadline });
    return `${label(w, m)}: no date yet, deadline ${deadline.toISOString()}`;
  },

  standin({ draft, now }) {
    const w = draft.world;
    const next = upcoming(w, now)[0];
    const done = played(w)[0];
    if (!next || !done) return null;
    const userId = `${draft.id}-standin`;
    const steamId64 = fakeSteamId(900_000 + w.teams.length + draft.id.length * 97);
    w.users.push(aUser({ id: userId, nickname: 'Zastępca' }));
    w.players.push(aPlayer({ steamId64, nickname: 'Zastępca' }));
    w.standinRegistrations.push({
      tournamentId: draft.id, userId, steamId64, nickname: 'Zastępca', mmr: 4200, positions: ['mid'], status: 'verified',
      createdAt: new Date(now.getTime() - 20 * DAY), verifiedAt: new Date(now.getTime() - 19 * DAY),
    });
    const midOf = (teamId: string) => w.teamMembers.find((x) => x.teamId === teamId && x.position === 'mid' && x.kind === 'player')!;
    // Approved for game 2 of a played match: the stand-in played that game instead of the mid.
    const replaced = midOf(done.teamAId!);
    w.standinRequests.push({
      tournamentId: draft.id, id: `${done.id}-standin`, matchId: done.id, teamId: done.teamAId!, requestedBy: captainOf(w, done.teamAId!),
      replacedMemberId: replaced.id, replacedMmr: replaced.mmr ?? null, standinSteamId64: steamId64, standinNickname: 'Zastępca', standinMmr: 4200,
      standinRegistrationUserId: userId, gameNumbers: [2], status: 'approved',
      respondedBy: captainOf(w, done.teamBId!), respondedAt: new Date(done.scheduledAt!.getTime() - 2 * HOUR), createdAt: new Date(done.scheduledAt!.getTime() - 5 * HOUR),
    });
    const game2 = w.games.find((g) => g.matchId === done.id && g.number === 2);
    const line = game2 && w.performances.find((p) => p.gameId === game2.id && p.steamId64 === replaced.steamId64);
    if (line) line.steamId64 = steamId64;
    // Asked for the whole of a match to come, not answered yet.
    const waiting = midOf(next.teamBId!);
    w.standinRequests.push({
      tournamentId: draft.id, id: `${next.id}-standin`, matchId: next.id, teamId: next.teamBId!, requestedBy: captainOf(w, next.teamBId!),
      replacedMemberId: waiting.id, replacedMmr: waiting.mmr ?? null, standinSteamId64: steamId64, standinNickname: 'Zastępca', standinMmr: 4200,
      standinRegistrationUserId: userId, gameNumbers: [], status: 'pending', createdAt: new Date(now.getTime() - 3 * HOUR),
    });
    return `approved for game 2 of ${label(w, done)}; asked for ${label(w, next)}`;
  },

  tiebreak({ draft, phase }) {
    const w = draft.world;
    if (phase !== 'playoffs' && phase !== 'finished') return null;
    const group = w.groups.find((g) => g.id === 'A');
    if (!group) return null;
    const [, second, third] = draft.table('A');
    const last = Math.max(...w.matches.filter((m) => m.groupId === 'A').map((m) => m.completedAt?.getTime() ?? 0));
    const stage = w.stages.find((s) => s.id === group.stageId)!;
    const tieRef = `${stage.id}:A:2-3`;
    const m = draft.match({
      id: 'A-tiebreak', stageId: stage.id, groupId: 'A', round: Math.max(...w.matches.filter((x) => x.groupId === 'A').map((x) => x.round)) + 1,
      kind: 'tiebreak', tieRef, bestOf: 1, teamAId: second, teamBId: third, scheduledAt: new Date(last + DAY),
    });
    // The team the bracket already has wins it.
    draft.play(m, 1);
    stage.state = {
      ...(stage.state ?? { tieDecisions: [] }),
      tieDecisions: [...(stage.state?.tieDecisions ?? []), {
        tieRef, order: [second, third], reason: 'tiebreak_match', decidedBy: SEED_ADMIN_USER_ID, decidedAt: m.completedAt!.toISOString(),
      }],
    };
    return `${label(w, m)}: bo1 for second place in Grupa A`;
  },

  showmatch({ draft, phase, now }) {
    const w = draft.world;
    const stage = w.stages.find((s) => s.kind !== 'bracket');
    const teams = w.groupTeams.map((g) => g.teamId);
    if (!stage || teams.length < 2) return null;
    const out = w.teams.filter((t) => t.status === 'eliminated').map((t) => t.id);
    const [a, b] = out.length >= 2 ? out : [teams[0], teams[teams.length - 1]];
    const done = phase === 'finished';
    const m = draft.match({
      id: 'showmatch', stageId: stage.id, round: 1, kind: 'showmatch', kindNote: 'Mecz pokazowy', bestOf: 1, teamAId: a, teamBId: b,
      scheduledAt: new Date(now.getTime() + (done ? -2 : 2) * DAY),
    });
    if (done) draft.play(m);
    return `${label(w, m)}: ${done ? 'played' : 'in two days'}`;
  },

  rematch({ draft, now }) {
    const w = draft.world;
    const original = played(w)[0];
    if (!original) return null;
    const at = new Date(original.scheduledAt!.getTime() + 2 * DAY);
    const m = draft.match({
      id: `${original.id.slice(draft.id.length + 1)}-rematch`, stageId: original.stageId, groupId: original.groupId, round: original.round,
      matchday: original.matchday, kind: 'rematch', kindNote: 'Powtórka po awarii serwera', replacesMatchId: original.id, bestOf: original.bestOf,
      teamAId: original.teamAId, teamBId: original.teamBId, schedulingMethod: original.schedulingMethod, scheduledAt: at,
    });
    if (at < now) draft.play(m);
    return `${label(w, m)} replays ${original.id} (${at < now ? 'played' : 'to come'})`;
  },

  walkover({ draft }) {
    const w = draft.world;
    const m = played(w).filter((x) => !w.standinRequests.some((r) => r.matchId === x.id))[1];
    if (!m) return null;
    const winner = m.winnerTeamId!;
    const loser = winner === m.teamAId ? m.teamBId! : m.teamAId!;
    const gone = new Set(w.games.filter((g) => g.matchId === m.id).map((g) => g.id));
    w.games = w.games.filter((g) => !gone.has(g.id));
    w.performances = w.performances.filter((p) => !gone.has(p.gameId));
    const games = m.bestOf === 2 ? 2 : Math.ceil((m.bestOf ?? 3) / 2);
    for (let n = 1; n <= games; n++) {
      w.games.push({
        tournamentId: draft.id, id: `${m.id}-forfeit-${n}`, matchId: m.id, number: n, dotaMatchId: null, isForfeit: true, forfeitTeamId: loser,
        radiantTeamId: m.teamAId, direTeamId: m.teamBId, radiantWin: winner === m.teamAId, source: 'manual', parsed: false, importedAt: m.completedAt ?? undefined,
      });
    }
    Object.assign(m, {
      scoreA: winner === m.teamAId ? games : 0, scoreB: winner === m.teamAId ? 0 : games,
      forfeitTeamId: loser, forfeitScope: 'series', forfeitReason: 'Walkower: drużyna nie stawiła się',
    });
    return `${label(w, m)}: walkover against ${teamName(w, loser)}`;
  },

  casters({ draft, now }) {
    const w = draft.world;
    const live = w.matches.filter((m) => m.status === 'live');
    const next = upcoming(w, now)[0];
    const targets = [...live, ...(next ? [next] : [])];
    if (!targets.length) return null;
    const main = `${draft.id}-caster-1`;
    const co = `${draft.id}-caster-2`;
    w.users.push(aUser({ id: main, nickname: 'Komentator', streamUrl: 'https://twitch.tv/seed_komentator' }), aUser({ id: co, nickname: 'Ekspert' }));
    w.tournamentMembers.push({ tournamentId: draft.id, userId: main, role: 'caster' }, { tournamentId: draft.id, userId: co, role: 'caster' });
    for (const m of targets) {
      w.matchCasters.push({ tournamentId: draft.id, matchId: m.id, userId: main, isMain: true }, { tournamentId: draft.id, matchId: m.id, userId: co, isMain: false });
    }
    return targets.map((m) => label(w, m)).join('; ');
  },

  penalties({ draft }) {
    const w = draft.world;
    const m = played(w).filter((x) => !w.standinRequests.some((r) => r.matchId === x.id))[2];
    if (!m) return null;
    m.draftPenalties = [{
      id: `${m.id}-penalty`, teamId: m.teamBId!, games: [1], level: 1, reason: 'Spóźniony wybór bohatera',
      issuedAt: new Date((m.completedAt ?? m.scheduledAt!).getTime() + 10 * MIN).toISOString(), issuedBy: SEED_ADMIN_USER_ID,
    }];
    return `${label(w, m)}: level 1 for ${teamName(w, m.teamBId)}, game 1`;
  },

  'signups-full'({ draft }) {
    const t = draft.world.tournaments[0];
    const count = draft.world.teams.length;
    t.settings = { ...t.settings!, registration: { ...t.settings!.registration, maxTeams: count } } as typeof t.settings;
    return `${count} of ${count} places taken`;
  },

  'lan-bracket'({ draft, phase, now }) {
    if (phase === 'finished') return null;
    const stageId = draft.stage({
      id: 'lan', kind: 'bracket', name: 'Finał LAN', defaultBestOf: 3, status: 'planned',
      settings: { type: 'single', teams: 4, thirdPlaceMatch: false, bestOf: { default: 3, final: 5 }, visible: true },
    });
    const start = new Date(now.getTime() + 21 * DAY);
    start.setUTCHours(12, 0, 0, 0);
    const matches = singleElimination([null, null, null, null]).map((m) => draft.match({
      id: `lan-${m.id}`, stageId, round: m.round, bestOf: m.id === 'F' ? 5 : 3, bracketSide: m.side, bracketPosition: m.position, code: m.id,
      nextWinnerMatchId: m.next ? `lan-${m.next.id}` : undefined, nextWinnerSlot: m.next?.slot,
      scheduledAt: new Date(start.getTime() + ((m.round - 1) * 4 + (m.position - 1) * 2) * HOUR),
    }));
    return `${matches.length} matches of the LAN bracket, no teams yet, from ${start.toISOString().slice(0, 10)}`;
  },

  // One prize for every rule Nagrody knows (PRIZES.md, "The decision"), and one hidden.
  prizes({ draft, phase }) {
    const w = draft.world;
    const t = w.tournaments[0];
    t.features = { ...t.features!, prizes: { enabled: true } } as typeof t.features;
    const add = (id: string, category: string, rule: PrizeRule, prize: Partial<PrizeRow>) =>
      w.prizes.push({ tournamentId: draft.id, id, category, description: '', rule: { ...rule }, position: w.prizes.length + 1, ...prize });
    const picture = (name: string) => ({ imageUrl: `/logos/wiosenna/prizes/${name}.webp` });
    const place = (from: number, to: number): PrizeRule => ({ kind: 'place', from, to });
    add('first-money', '1. miejsce', place(1, 1), { amount: 5000, currency: 'PLN', description: 'Do podziału w drużynie' });
    add('first-mouse', '1. miejsce', place(1, 1), { details: 'Mysz bezprzewodowa', quantity: 5, ...picture('mouse') });
    add('second-money', '2. miejsce', place(2, 2), { amount: 2500, currency: 'PLN' });
    add('second-pad', '2. miejsce', place(2, 2), { details: 'Podkładka XL', quantity: 5, ...picture('mousepad') });
    add('third-diploma', 'Miejsca 3–4', place(3, 4), { details: 'Dyplom', quantity: 5, ...picture('diploma') });
    add('mvp', 'MVP finału', { kind: 'final-mvp' }, { details: 'Mysz bezprzewodowa', ...picture('mouse') });
    add('kills', 'Rzeźnik', { kind: 'statistic', metric: 'kills', by: 'game' }, { details: 'Podkładka XL', ...picture('mousepad') });
    add('support', 'Najlepszy support', { kind: 'statistic', metric: 'score', by: 'average', role: 'support' }, { details: 'Kufel pamiątkowy', ...picture('mug') });
    add('viewer', 'Dla widza', { kind: 'hand', how: 'Losowanie na streamie po finale' },
      { details: 'Puzzle pamiątkowe', ...picture('puzzle'), winnerName: phase === 'finished' ? 'widz_z_czatu' : null });
    add('hidden', 'Niespodzianka', { kind: 'hand', how: 'Ogłosimy w finale' }, { details: 'Koszulka', visible: false });
    return `switched on, ${w.prizes.length} prizes, one hidden`;
  },

  pickem({ draft }) {
    const t = draft.world.tournaments[0];
    t.features = { ...t.features!, pickem: { ...t.features!.pickem, enabled: true } } as typeof t.features;
    return 'switched on';
  },

  fantasy({ draft }) {
    const t = draft.world.tournaments[0];
    t.features = { ...t.features!, fantasy: { ...t.features!.fantasy, enabled: true } } as typeof t.features;
    return 'switched on';
  },

  cards({ draft }) {
    const t = draft.world.tournaments[0];
    t.features = { ...t.features!, cards: { ...t.features!.cards, enabled: true, twitchChannels: ['seed_kanal'] } } as typeof t.features;
    return 'switched on';
  },
};

/**
 * Writes the asked-for facts, each into the first of its hosts (in HOSTS order) that is built and
 * has a place for it. `drafts` are this run's tournaments, already built. Returns what it wrote;
 * `unplaced` names the facts that found no place.
 */
export function applyFacts(drafts: ReadonlyMap<string, { draft: TournamentDraft; phase: Phase }>, facts: readonly Fact[], now: Date): FactNote[] {
  const notes: FactNote[] = [];
  for (const fact of facts) {
    if (fact === 'previous-edition') continue;
    for (const host of HOSTS[fact]) {
      const built = drafts.get(host);
      if (!built) continue;
      const where = APPLY[fact]({ draft: built.draft, phase: built.phase, now });
      if (!where) continue;
      const note = { fact, tournamentId: host, where };
      built.draft.world.facts.push(note);
      notes.push(note);
      break;
    }
  }
  return notes;
}

/** The facts asked for that no tournament took, with what each needs. */
export function unplaced(facts: readonly Fact[], placed: readonly FactNote[]): FactNote[] {
  return facts.filter((f) => !placed.some((n) => n.fact === f)).map((fact) => ({ fact, tournamentId: '', where: `not placed: needs ${NEEDS[fact]}` }));
}

