// What the server sends to the prototype once per tournament: plain JSON, no dates, no e-mails.
// Everything else (tables, records, who is live) is computed from it for a moment of the season.

import type { TournamentConfig } from '@/types/tournament';

export const TOURNAMENTS = ['pdl-s2', 'wiosenna', 'letnia', 'pdl'] as const;
export type TournamentSlug = (typeof TOURNAMENTS)[number];
export const STATES = ['registration', 'season', 'matchday', 'playoffs', 'finished'] as const;
export type StateKey = (typeof STATES)[number];
export const USERS = ['guest', 'player', 'captain', 'caster', 'organizer'] as const;
export type UserKey = (typeof USERS)[number];
export const FEATURES = ['pickem', 'fantasy'] as const;
export type FeatureKey = (typeof FEATURES)[number];
/** How a page change moves; the first is the owner's choice (2026-12-29), the rest only by `&fx=`. */
export const TRANSITIONS = ['mgla', 'kierunek', 'kurtyna', 'glebia', 'kaskada'] as const;
export type TransitionKey = (typeof TRANSITIONS)[number];
/**
 * The phone's navigations of WP-89 in the picker's order ("Telefon", `&phone=1` is the first). The
 * design's registry (`v10-klasyka-z-boku/phone/index.tsx`) has exactly one version for each key.
 */
export const PHONE_KEYS = ['pasek', 'arkusz', 'pokretlo', 'zakladki', 'kafelki'] as const;
export type PhoneKey = (typeof PHONE_KEYS)[number];
/** 0 is the frame's own bars, 1 to PHONES the versions. */
export const PHONES = PHONE_KEYS.length;
/** The owner's choice, "Arkusz" (2026-12-29); the others only by `&phone=N`. */
export const PHONE_DEFAULT = PHONE_KEYS.indexOf('arkusz') + 1;

/** What the picker chooses; carried by every address inside the prototype. */
export interface Choice {
  t: TournamentSlug;
  s: StateKey;
  u: UserKey;
  /** Features forced on; both unless the address says otherwise (`&on=none`). */
  on: FeatureKey[];
  /** How a page change moves. */
  fx: TransitionKey;
  /** The phone's navigation: 0 the frame's own bars, else a version of WP-89. */
  phone: number;
}

export type Position = 'carry' | 'mid' | 'offlane' | 'soft_support' | 'hard_support';

export interface BundleStage {
  id: string;
  position: number;
  kind: 'round_robin' | 'swiss' | 'bracket';
  name: string;
  ranking: unknown;
  bestOf: number;
  settings: Record<string, unknown>;
}
export interface BundleGroup { id: string; stageId: string; name: string; position: number; tier: number | null; color: string | null; medalUrl: string | null; highlights: { color: string; count: number; from: 'top' | 'bottom' }[] }
export interface BundleGroupTeam { groupId: string; teamId: string; seed: number | null }
export interface BundleTeam {
  id: string;
  name: string;
  tag: string | null;
  logoUrl: string | null;
  motto: string | null;
  status: string;
  captainDiscord: string | null;
  seedMmr: number | null;
  registeredAt: number;
}
export interface BundleMember {
  id: string;
  teamId: string;
  steamId64: string | null;
  kind: 'player' | 'substitute' | 'coach';
  position: string | null;
  nickname: string;
  mmr: number | null;
  left: boolean;
  avatarUrl: string | null;
  /** Most played heroes in public games: [heroId, games, wins]. */
  recentHeroes: [number, number, number][];
  allHeroes: [number, number, number][];
}
export interface BundleMatch {
  id: string;
  stageId: string;
  groupId: string | null;
  round: number;
  matchday: number | null;
  kind: 'regular' | 'tiebreak' | 'rematch' | 'showmatch' | 'other';
  replacesMatchId: string | null;
  a: string | null;
  b: string | null;
  bestOf: number;
  status: 'scheduled' | 'live' | 'completed' | 'bye' | 'void';
  scheduledAt: number | null;
  /** The organizer's deadline to play it. */
  deadlineAt?: number | null;
  completedAt: number | null;
  scoreA: number | null;
  scoreB: number | null;
  winnerId: string | null;
  forfeitTeamId: string | null;
  forfeitScope: 'series' | 'games' | null;
  bracketSide: string | null;
  bracketPosition: number | null;
  code: string | null;
  nextWinner: { matchId: string; slot: 'a' | 'b' } | null;
  nextLoser: { matchId: string; slot: 'a' | 'b' } | null;
  /** LAN qualifier: which part of the format the pairing belongs to. */
  lqStage: 'A' | 'B' | 'F' | 'P' | null;
  lqSlot: string | null;
}
export interface BundleRuleParagraph { id: string; parentId: string | null; body: string; commentary: string | null }
export interface BundleRuleSection { id: string; title: string; paragraphs: BundleRuleParagraph[] }
export interface BundlePrize { id: string; category: string; description: string; details: string | null }
export interface BundleStandin { matchId: string; teamId: string; nickname: string; replaced: string | null; mmr?: number | null; replacedMmr?: number | null; avatar?: string | null }
export interface Edition { slug: string; name: string; startsAt: number | null; endsAt: number | null; logoUrl: string | null; primary: string; teams: number; champion: string | null }

export interface Bundle {
  slug: TournamentSlug;
  id: string;
  /** The tournament as `useTournament()` gives it (theme, links, hero media, features). */
  config: TournamentConfig;
  timeZone: string;
  stages: BundleStage[];
  groups: BundleGroup[];
  groupTeams: BundleGroupTeam[];
  teams: BundleTeam[];
  members: BundleMember[];
  matches: BundleMatch[];
  standins: BundleStandin[];
  rules: BundleRuleSection[];
  prizes: BundlePrize[];
  /** Every edition in the local database, this one included. */
  editions: Edition[];
  /** LAN qualifier: the four teams of the seeded group. */
  lanGroupA: string[];
  /** The stats hub's dataset as a JSON string (parsed once, on first use). */
  dataset: string;
}
