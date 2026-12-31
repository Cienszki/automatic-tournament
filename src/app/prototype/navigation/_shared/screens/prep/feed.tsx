'use client';

// What the match preparation works on. The maths and the state are the live tool's own (draft-prep/state.tsx,
// lib/draft-prep/engine.ts), untouched; only its requests are answered differently here: rosters and past
// stand-ins come from the public site, the matches from the season at the picker's moment, the players'
// histories, the patch, and the hero tables from the public site (navigation/prep-feed).

import React, { useEffect, useMemo } from 'react';
import { DraftPrepProvider, useDP, type DraftPrep } from '@/components/draft-prep/state';
import { presetMatchPrep } from '@/components/draft-prep/open';
import type { DpContext, DpHistory, DpStandin, DpTeam } from '@/lib/draft-prep/types';
import { useTournament } from '@/context/TournamentContext';
import { usePersona, useSeason } from '../../context';
import type { Season } from '../../season/season';
import { StatsStage } from '../../stats-stage';

const ASKED = /\/api\/draft-prep\/([a-z]+)(\?.*)?$/;
const OURS = '/prototype/navigation/prep-feed/';
const STEAM64 = 76561197960265728n;
const seasons = new Map<string, Season>();
const json = (data: unknown) => ({ ok: true, status: 200, json: () => Promise.resolve(data) }) as unknown as Response;

/** Rosters from the public site (or, without it, from the prototype's own data) and the matches still to come. */
async function contextOf(season: Season, real: typeof fetch): Promise<DpContext> {
  const { world } = season;
  const live = await real(`${OURS}context?tournamentId=${encodeURIComponent(world.bundle.id)}`).then((r) => (r.ok ? (r.json() as Promise<DpContext>) : null)).catch(() => null);
  const known = new Map((live?.teams ?? []).map((t) => [t.id, t]));
  const teams = season.teams.map((t): DpTeam => known.get(t.id) ?? {
    id: t.id, name: t.name, tag: t.tag ?? undefined, logoUrl: t.logoUrl ?? undefined, registeredAt: t.registeredAt,
    players: t.players.filter((p) => !p.substitute).map((p) => ({ sid64: p.id, sid32: String(BigInt(p.id) - STEAM64), name: p.name, role: p.role ?? undefined, avatar: p.avatar ?? undefined, smurfs: 0 })),
  });
  const byId = new Map(teams.map((t) => [t.id, t]));
  // Stand-ins of the season's own matches, whose accounts are known from the public list. FIXTURE: the second
  // one a team asked for is still waiting for the organizer, so that state can be seen too.
  const standins = (matchId: string): DpStandin[] => {
    const seen = new Map<string, number>();
    return world.bundle.standins.filter((x) => x.matchId === matchId).flatMap((x) => {
      const team = byId.get(x.teamId);
      const who = team?.pastStandins?.find((p) => p.name === x.nickname);
      const out = team?.players.find((p) => p.name === x.replaced);
      if (!who || !out) return [];
      const n = seen.get(x.teamId) ?? 0;
      seen.set(x.teamId, n + 1);
      return [{ teamId: x.teamId, replaces: out.sid64, sid32: who.sid32, name: x.nickname, status: n ? 'pending' as const : 'approved' as const, games: [] }];
    });
  };
  const matches = season.matches.filter((m) => m.a && m.b && (m.status === 'upcoming' || m.status === 'live'))
    .map((m) => ({ id: m.id, teamA: m.a!, teamB: m.b!, status: m.status === 'live' ? 'live' : 'scheduled', scheduledFor: m.at ? new Date(m.at).toISOString() : undefined, bestOf: m.bestOf, standins: standins(m.id) }));
  return { teams, matches };
}

if (typeof window !== 'undefined' && !(window as { __navPrep?: boolean }).__navPrep) {
  (window as { __navPrep?: boolean }).__navPrep = true;
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const hit = ASKED.exec(url);
    if (!hit) return real(input, init);
    const [, what, query = ''] = hit;
    const q = new URLSearchParams(query);
    const season = seasons.get(q.get('tournamentId') ?? '');
    if (what === 'context' && season) return json(await contextOf(season, real));
    if (season) q.set('tournamentId', season.world.bundle.id);
    const res = await real(`${OURS}${what}?${q}`, init);
    if (what !== 'history' || !res.ok || !latest) return res;
    // Games of this tournament after the picker's moment have not happened yet.
    const now = new Set(latest.dataset.games.map((g) => String(g.id)));
    const later = new Set(latest.world.dataset.games.map((g) => String(g.id)).filter((id) => !now.has(id)));
    const h = (await res.json()) as DpHistory;
    return json({ ...h, rows: h.rows.filter((r) => !later.has(String(r[0]))) });
  };
}
let latest: Season | null = null;

/** The tool's state for the season at its moment, with the picker's visitor as the signed-in captain. */
export function PrepFeed({ pair, children }: { pair?: [string, string]; children: React.ReactNode }) {
  const season = useSeason();
  latest = season;
  return <StatsStage view="przygotowanie"><Inner pair={pair} season={season}>{children}</Inner></StatsStage>;
}
function Inner({ pair, season, children }: { pair?: [string, string]; season: Season; children: React.ReactNode }) {
  const { tournament } = useTournament();
  const tid = tournament?.id ?? '';
  if (tid) seasons.set(tid, season);
  const [a, b] = pair ? pair.map((x) => season.team(x)?.id) : [];
  // The address names a match: the tool opens on it, as from "Przygotuj draft" on the live site.
  useEffect(() => { if (tid && a && b) presetMatchPrep(tid, { us: a, them: b }); }, [tid, a, b]);
  return <DraftPrepProvider key={tid}>{children}</DraftPrepProvider>;
}

/** The live state, with the prototype's visitor in place of the account. */
export function usePrep(): DraftPrep {
  const dp = useDP();
  const me = usePersona();
  return useMemo(() => {
    const captainTeam = me.isCaptain ? dp.teams.find((t) => t.id === me.team?.id) ?? null : null;
    return { ...dp, loggedIn: me.key !== 'guest', captainTeam, captainNext: captainTeam ? dp.nextOf(captainTeam.id) : null, myTeamIsCaptain: !!captainTeam && captainTeam.id === dp.us?.id };
  }, [dp, me]);
}
