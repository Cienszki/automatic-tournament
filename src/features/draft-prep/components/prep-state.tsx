'use client';

// The state of match preparation. The season's teams and matches come with the page's HTML; the games
// and the meta follow, and from them the live tool's maths (src/lib/draft-prep/engine.ts) reckons with the
// two line-ups. Every number of the page comes from that engine; the pieces only look numbers up.

import { useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useFrame } from '@/features/site/frame';
import { eloNow, type Model } from '@/features/stats';
import { useSeasonModel } from '@/features/stats/view';
import {
  applyEdits, buildProfile, draftOrder, heroMeta, makeRoleFit, playerModel, teamHabits, tournamentPairs, viewOf,
  type DraftInput, type DraftStep, type DraftView, type PlayerModel,
} from '@/lib/draft-prep/engine';
import type { PrepContext, PrepMatch, PrepStandin, PrepTeam } from '../domain/context';
import { benchOf, lineupOf, waitingOf, type Slot } from '../domain/lineup';
import { useCorrections, useDraft, useLineupChanges, type Draft, type TeamEdits } from './kept';
import { useMatchups, useMeta } from './sources';

export type SideKey = 'us' | 'them';

// -- The season: for the first screen too ------------------------------------------------------------------

const Season = createContext<PrepContext | null>(null);
export const PrepSeason = ({ context, children }: { context: PrepContext; children: ReactNode }) => <Season.Provider value={context}>{children}</Season.Provider>;

/** Chosen inside the tool, so its sides stay as they are; from anywhere else a captain's own team is ours. */
let chosen = '';

export function usePrepSeason() {
  const context = useContext(Season);
  if (!context) throw new Error('usePrepSeason: outside match preparation');
  const { visitor, href, go } = useFrame();
  const { teams, matches, dates } = context;
  const team = (id: string | null | undefined) => teams.find((x) => x.id === id) ?? null;
  const nextOf = (id: string) => matches.find((m) => m.a === id || m.b === id) ?? null;
  const mine = visitor.places.team?.captain ? team(visitor.places.team.id) : null;
  const next = mine && nextOf(mine.id);
  return {
    teams, matches, dates, team, nextOf,
    signedIn: visitor.signedIn,
    /** The team the visitor captains, its next match and the rival in it. */
    captain: mine && { team: mine, next, rival: next && team(next.a === mine.id ? next.b : next.a) },
    /** The preparation of a match: ours first. `replace`: in the place of the pair that is open. */
    openPair: (us: PrepTeam, them: PrepTeam, replace = false) => { chosen = `${us.slug}/${them.slug}`; go(href({ kind: 'prep', pair: [us.slug, them.slug] }), { replace }); },
    openStart: () => go(href({ kind: 'prep' })),
  };
}

// -- One match ---------------------------------------------------------------------------------------------

export interface Side {
  key: SideKey;
  team: PrepTeam;
  line: Slot[];
  bench: Slot[];
  /** Reported stand-ins who wait for the organizer. */
  waiting: PrepStandin[];
  /** Each of the five as the engine knows them; in the order of `line`. */
  players: PlayerModel[];
  edits: TeamEdits;
  setSlot: (place: number, slot: Slot | null) => void;
  setOrder: (players: string[]) => void;
  takeOut: (player: string, hero: number) => void;
  putIn: (player: string, hero: number) => void;
  clearEdits: () => void;
}

export interface Prep {
  us: Side;
  them: Side;
  match: PrepMatch | null;
  /** The season is here: heroes and numbers can be shown. */
  ready: boolean;
  failed: 'season' | 'meta' | null;
  model: Model | null;
  order: DraftStep[];
  draft: Draft;
  /** Null until the season and the meta are here. */
  input: DraftInput | null;
  view: DraftView | null;
}

const PrepState = createContext<Prep | null>(null);
export function usePrep(): Prep {
  const value = useContext(PrepState);
  if (!value) throw new Error('usePrep: outside a match');
  return value;
}

/** The season's own knowledge of heroes, players and teams, once for both sides. */
function useKnowledge() {
  const season = useSeasonModel();
  const meta = useMeta();
  const model = season === 'failed' ? null : season;
  const known = meta === 'failed' ? null : meta;
  return useMemo(() => ({
    model, meta: known, failed: season === 'failed' ? 'season' as const : meta === 'failed' ? 'meta' as const : null,
    fit: makeRoleFit(model, null), rows: heroMeta(known), pairs: tournamentPairs(model), elo: model ? eloNow(model) : new Map<string, number>(),
  }), [model, known, season, meta]);
}
type Knowledge = ReturnType<typeof useKnowledge>;

function useSide(key: SideKey, team: PrepTeam, standins: readonly PrepStandin[], kept: Kept, { model, meta, fit, rows }: Knowledge): Side & { habits: DraftInput['habitsUs'] } {
  const changes = kept.changes.of(team.id);
  const edits = kept.edits.all[team.id] ?? NO_EDITS;
  const line = useMemo(() => lineupOf(team, standins, changes), [team, standins, changes]);
  const players = useMemo(() => line.map((s) => {
    const profile = buildProfile({ key: s.key, sid32: s.sid32, sid64: s.sid64, name: s.name, role: s.role ?? undefined }, model, undefined, meta, fit);
    return applyEdits(playerModel(profile, rows, fit), edits.out?.[s.key], edits.add?.[s.key]);
  }), [line, model, meta, fit, rows, edits]);
  const habits = useMemo(() => {
    const order = edits.order?.filter((k) => line.some((s) => s.key === k));
    return { ...teamHabits(model, team.id), fixed: order?.length ? new Map(order.map((k, i) => [k, i])) : undefined };
  }, [model, team.id, edits.order, line]);
  return {
    key, team, line, players, edits, habits, bench: benchOf(team, line), waiting: waitingOf(team, standins, line),
    setSlot: (place, slot) => kept.changes.set(team.id, place, slot),
    setOrder: (order) => kept.edits.setOrder(team.id, order),
    takeOut: (player, hero) => kept.edits.takeOut(team.id, player, hero),
    putIn: (player, hero) => kept.edits.putIn(team.id, player, hero),
    clearEdits: () => kept.edits.clear(team.id),
  };
}
const NO_EDITS: TeamEdits = {};
const NO_STANDINS: PrepStandin[] = [];
interface Kept { changes: ReturnType<typeof useLineupChanges>; edits: ReturnType<typeof useCorrections> }

const ORDER = draftOrder();

/** A captain who came to the match from elsewhere sees it from their own side, whichever team the address names first. */
function useOwnSide(us: PrepTeam, them: PrepTeam) {
  const { captain } = usePrepSeason();
  const { href } = useFrame();
  const router = useRouter();
  const flip = captain?.team.id === them.id && chosen !== `${us.slug}/${them.slug}`;
  const to = href({ kind: 'prep', pair: [them.slug, us.slug] });
  useEffect(() => { if (flip) router.replace(to, { scroll: false }); }, [flip, to, router]);
}

export function PrepProvider({ us, them, children }: { us: PrepTeam; them: PrepTeam; children: ReactNode }) {
  const { data: { tournamentId } } = useFrame();
  const { matches } = usePrepSeason();
  useOwnSide(us, them);
  const know = useKnowledge();
  const match = matches.find((m) => (m.a === us.id && m.b === them.id) || (m.a === them.id && m.b === us.id)) ?? null;
  const standins = match?.standins ?? NO_STANDINS;
  const kept: Kept = { changes: useLineupChanges(tournamentId), edits: useCorrections(tournamentId) };
  const [ours, theirs] = [useSide('us', us, standins, kept, know), useSide('them', them, standins, kept, know)];
  const draft = useDraft(tournamentId, `${us.id}|${them.id}`);
  const { usFirst, steps, assign } = draft;
  const mu = useMatchups(steps);
  const input = useMemo<DraftInput | null>(() => (!know.meta || !know.model ? null : {
    order: ORDER, usFirst, steps, assign, us: { team: us.id, players: ours.players }, them: { team: them.id, players: theirs.players },
    habitsUs: ours.habits, habitsThem: theirs.habits, meta: know.rows, mu, pairs: know.pairs, ht: null, fit: know.fit,
    elo: [know.elo.get(us.id) ?? 1500, know.elo.get(them.id) ?? 1500],
  }), [know, usFirst, steps, assign, us.id, them.id, ours.players, theirs.players, ours.habits, theirs.habits, mu]);
  const view = useMemo(() => (input ? viewOf(input) : null), [input]);
  return <PrepState.Provider value={{ us: ours, them: theirs, match, ready: know.model !== null && (know.meta !== null || know.failed === 'meta'), failed: know.failed, model: know.model, order: ORDER, draft, input, view }}>{children}</PrepState.Provider>;
}
