'use client';

// What the layout of Drużyny knows and every part of its pages uses: the band's teams, and which of
// them is shown. A move inside Drużyny shows the new team at once in the band (it has every team
// already), while its page is still on the way.

import { useLocale } from 'next-intl';
import { createContext, useContext, useMemo, type CSSProperties, type ReactNode } from 'react';
import { useFrame } from '@/features/site/frame';
import type { BandTeam } from '../domain/band';
import { takesPart } from '../domain/status';

interface TeamsValue {
  /** The band: every team that takes part, and a rejected one while its own page is open. */
  teams: BandTeam[];
  byId: ReadonlyMap<string, BandTeam>;
  bySlug: ReadonlyMap<string, BandTeam>;
  /** The team the address names or is on its way to: the opening one on Drużyny itself; null for a name nobody has. */
  shown: BandTeam | null;
  /** The open player's name in the address. */
  player: string | null;
  mmrCap: number | null;
  /** A number in the tournament's language. */
  number: (n: number) => string;
}

const TeamsContext = createContext<TeamsValue | null>(null);

export function useTeams(): TeamsValue {
  const value = useContext(TeamsContext);
  if (!value) throw new Error('useTeams: outside Drużyny');
  return value;
}

export function TeamsProvider({ teams, opening, mmrCap, children }: { teams: BandTeam[]; opening: string | null; mmrCap: number | null; children: ReactNode }) {
  const { here, going } = useFrame();
  const locale = useLocale();
  const at = going ?? here;
  const address = at.kind === 'team' ? at.id : at.kind === 'player' ? at.team : null;
  const player = at.kind === 'player' ? at.id : null;
  const value = useMemo<TeamsValue>(() => {
    const format = new Intl.NumberFormat(locale);
    const shown = (address === null ? teams.find((t) => t.id === opening) : teams.find((t) => t.slug === address) ?? teams.find((t) => t.id === address)) ?? null;
    return {
      teams: teams.filter((t) => takesPart(t) || t === shown), byId: new Map(teams.map((t) => [t.id, t])), bySlug: new Map(teams.map((t) => [t.slug, t])), player, mmrCap, number: (n) => format.format(n), shown,
    };
  }, [teams, opening, address, player, mmrCap, locale]);
  return <TeamsContext.Provider value={value}>{children}</TeamsContext.Provider>;
}

/** CSS variables of an element's style. */
export const vars = (values: Record<`--${string}`, string | number>): CSSProperties => values as CSSProperties;

/** The team's one colour for everything inside. A team that no longer plays keeps it, drawn grey (teams.css). */
export const teamVars = (team: BandTeam | undefined | null): CSSProperties => vars({ '--team': team?.color ?? 'var(--accent)' });
