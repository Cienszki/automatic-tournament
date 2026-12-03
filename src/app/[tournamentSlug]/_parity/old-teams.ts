// Test helper: what the old teams page showed, its mapping ported from
// ce108a7:src/app/[tournamentSlug]/teams/page.tsx and src/components/pdl/TeamCard.tsx.

import type { Data, OldCapture } from './old-capture';

export interface OldTeamCard {
  id: string;
  name: string;
  logoUrl: string;
  /** The division badge's text; null: no badge. */
  badge: string | null;
  /** The number in the badge. */
  ranking: number;
  /** The stored results as the card drew them, left to right. */
  form: string[];
  /** Nickname and role of the players the card listed, in order. */
  players: [string, string][];
  discord: string | null;
  /** The badge of a status that is not verified or eliminated. */
  status: string | null;
  data: Data;
}

function playersOf(capture: OldCapture, teamId: string, team: Data): Data[] {
  const subcollection = () => capture.docs('teams.players').filter((p) => p.parent === teamId).map((p) => ({ id: p.id, ...p.data }));
  if (capture.legacy) return subcollection();
  const rosterMap = team.roster as Record<string, Data> | undefined;
  if (rosterMap && Object.keys(rosterMap).length > 0) {
    return Object.entries(rosterMap).map(([steamId64, info]) => ({ id: steamId64, nickname: info.nickname, role: info.role, mmr: info.mmr }));
  }
  return subcollection();
}

function computeDivisionRankings(teams: Data[]): Record<string, number> {
  const rankings: Record<string, number> = {};
  const byDivision: Record<string, Data[]> = {};
  teams.forEach((t) => {
    const div = t.divisionId || 'none';
    if (!byDivision[div]) byDivision[div] = [];
    byDivision[div].push(t);
  });
  Object.values(byDivision).forEach((divTeams) => {
    const getPoints = (t: Data): number => {
      const stats = t.stats;
      if (stats?.points !== undefined) return stats.points as number;
      const w: number = stats?.wins ?? t.wins ?? 0;
      const d: number = stats?.draws ?? t.draws ?? 0;
      return w * 2 + d;
    };
    [...divTeams]
      .sort((a, b) => {
        const diff = getPoints(b) - getPoints(a);
        return diff !== 0 ? diff : (a.name || '').localeCompare(b.name || '', 'pl');
      })
      .forEach((t, idx) => { rankings[t.id] = idx + 1; });
  });
  return rankings;
}

const ROLE_ORDER = ['Carry', 'Mid', 'Offlane', 'Soft Support', 'Hard Support'];
const roleRank = (role: string) => (ROLE_ORDER.indexOf(role) === -1 ? 99 : ROLE_ORDER.indexOf(role));

export function oldTeamsPage(capture: OldCapture): OldTeamCard[] {
  const all = capture.docs('teams').map((d): Data => ({ ...d.data, id: d.id, players: playersOf(capture, d.id, d.data) }));
  // The legacy branch showed the collection as it came: no order, no BYE filter.
  const visible = capture.legacy ? all : all.filter((t) => !t.isSwissBye);
  if (!capture.legacy) {
    const divisionOrder: Record<string, number> = { elite: 1, challenger: 2, adept: 3 };
    visible.sort((a, b) => {
      const aDivOrder = divisionOrder[a.divisionId?.toLowerCase() || ''] || 999;
      const bDivOrder = divisionOrder[b.divisionId?.toLowerCase() || ''] || 999;
      if (aDivOrder !== bDivOrder) return aDivOrder - bDivOrder;
      return (a.name || '').localeCompare(b.name || '', 'pl');
    });
  }
  const rankings = computeDivisionRankings(visible);
  return visible.map((t) => ({
    id: t.id,
    name: t.name,
    logoUrl: t.logoUrl ?? '',
    badge: t.division ? String(t.division) : null,
    ranking: rankings[t.id],
    form: t.recentForm && t.recentForm.length > 0 ? [...t.recentForm].slice(0, 5).reverse() : [],
    players: [...(t.players as Data[])].sort((a, b) => roleRank(a.role) - roleRank(b.role)).slice(0, 5).map((p) => [p.nickname, p.role]),
    discord: t.captainDiscordUsername || t.discordUsername || null,
    status: t.status && ['pending', 'rejected', 'warning', 'banned'].includes(t.status) ? t.status : null,
    data: t,
  }));
}
