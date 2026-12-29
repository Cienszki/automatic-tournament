// Test helper: what the old teams page showed, its mapping ported from
// ce108a7:src/app/[tournamentSlug]/teams/page.tsx and src/components/pdl/TeamCard.tsx.

import type { Data, OldCapture } from './old-capture';

export interface OldTeamCard {
  id: string;
  name: string;
  logoUrl: string;
  /** The division badge's text; null: no badge. */
  badge: string | null;
  /** Nickname and role of the players the card listed, in order. */
  players: [string, string][];
  discord: string | null;
  /** The badge of a status that is not verified or eliminated. */
  status: string | null;
  data: Data;
}

export function playersOf(capture: OldCapture, teamId: string, team: Data): Data[] {
  const subcollection = () => capture.docs('teams.players').filter((p) => p.parent === teamId).map((p) => ({ id: p.id, ...p.data }));
  if (capture.legacy) return subcollection();
  const rosterMap = team.roster as Record<string, Data> | undefined;
  if (rosterMap && Object.keys(rosterMap).length > 0) {
    return Object.entries(rosterMap).map(([steamId64, info]) => ({ id: steamId64, nickname: info.nickname, role: info.role, mmr: info.mmr }));
  }
  return subcollection();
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
  return visible.map((t) => ({
    id: t.id,
    name: t.name,
    logoUrl: t.logoUrl ?? '',
    badge: t.division ? String(t.division) : null,
    players: [...(t.players as Data[])].sort((a, b) => roleRank(a.role) - roleRank(b.role)).slice(0, 5).map((p) => [p.nickname, p.role]),
    discord: t.captainDiscordUsername || t.discordUsername || null,
    status: t.status && ['pending', 'rejected', 'warning', 'banned'].includes(t.status) ? t.status : null,
    data: t,
  }));
}
