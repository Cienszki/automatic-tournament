'use client';

// Who casts a match, for the caster corner and for the places that offer "Castuj" (Terminarz, a
// match's sheet). The visitor's own claims are kept in this browser (season/casting.ts).

import { useMemo } from 'react';
import { usePersona, useSeason } from '../context';
import { useKept } from '../kept';
import { seedCasters, withMain, type Caster } from '../season/casting';
import type { SeasonMatch } from '../season/season';

/** A stored stream ("twitch.tv/nick") as a link. */
export const streamHref = (stream: string): string => (/^https?:/.test(stream) ? stream : `https://${stream}`);

/** The tournament's other casters (FIXTURE: players of the last teams, by rule) and the visitor as a caster. */
export function useCasters(): { me: Omit<Caster, 'main'>; others: Omit<Caster, 'main'>[] } {
  const season = useSeason();
  const persona = usePersona();
  return useMemo(() => {
    const me = { id: 'me', name: persona.name ?? '', avatar: persona.avatar, stream: persona.discord ? `twitch.tv/${persona.discord.replace('@', '')}` : null };
    const others = [...season.world.teams].reverse().slice(1).flatMap((x) => x.players.slice(2, 3)).filter((p) => p.name !== persona.name && p.avatar).slice(0, 2)
      .map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, stream: `twitch.tv/${p.slug}` }));
    return { me, others };
  }, [season.world, persona]);
}

/** The visitor's changes to who casts what, by match id, kept in this browser. */
export function useCastingChanges(): [Record<string, Caster[]>, (v: Record<string, Caster[]>) => void] {
  const season = useSeason();
  return useKept<Record<string, Caster[]>>(`nav-casting:${season.world.slug}`, {});
}

/**
 * Who casts a match, the lead first, for every visitor: the fixture's casters (one of them the picker's
 * caster) with the changes made in this browser. Empty when nobody does, or the teams are not known yet.
 */
export function useCastersOf(): (m: SeasonMatch) => Caster[] {
  const season = useSeason();
  const { me, others } = useCasters();
  const [changed] = useCastingChanges();
  const persona = usePersona();
  const caster = season.persona('caster');
  const self = persona.isCaster ? me : { id: 'me', name: caster.name ?? '', avatar: caster.avatar, stream: caster.player ? `twitch.tv/${caster.player.slug}` : caster.discord ? `twitch.tv/${caster.discord.replace('@', '')}` : null };
  return (m) => {
    if (!m.a || !m.b || m.status === 'bye') return [];
    // Nobody casts a match of their own team (the fixture's casters are players).
    const plays = (name: string) => [m.a, m.b].some((id) => season.world.teamById.get(id!)?.players.some((p) => p.name === name));
    const list = changed[m.id] ?? withMain(seedCasters(m.id, self, others.filter((o) => o.name !== self.name)).filter((c) => !plays(c.name)));
    return [...list].sort((x, y) => Number(y.main) - Number(x.main));
  };
}

/**
 * For a caster: what a match offers. `claim` for an upcoming match with both teams that nobody casts
 * yet ("Castuj"), `mine` for one the visitor casts, null otherwise and for anybody else.
 */
export function useCastable(): (m: SeasonMatch) => 'claim' | 'mine' | null {
  const persona = usePersona();
  const { me } = useCasters();
  const castersOf = useCastersOf();
  return (m) => {
    if (!persona.isCaster || m.status === 'done' || !m.a || !m.b) return null;
    const casters = castersOf(m);
    if (casters.some((c) => c.id === me.id)) return 'mine';
    return casters.length === 0 && m.status === 'upcoming' ? 'claim' : null;
  };
}
