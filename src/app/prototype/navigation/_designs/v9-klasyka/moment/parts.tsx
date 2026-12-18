'use client';

// Small things the moment redesigns share: words, the kills of the game on, the watch link and the
// one action each state asks for.

import { Tv } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { cn } from '@/lib/utils';
import { PlaceLink } from '../../../_shared/nav';
import type { Place } from '../../../_shared/places';
import { clockText } from '../../../_shared/pieces/matches';
import type { LiveGame } from '../../../_shared/fixtures/live';
import type { Moment } from './model';

/** Words the card did not need (Polish only, as the prototype is). */
export const W = {
  kills: 'Zabójstwa',
  gold: 'złota',
  lead: 'prowadzi',
  also: 'Też na żywo',
  vs: 'vs',
  closes: 'Zapisy do',
  until: 'Do końca zapisów',
  untilDraw: 'Do losowania',
  champion: 'Mistrz',
  runnerUp: 'Finalista',
  kickoff: 'Start meczu',
  now: 'Teraz',
};

type Live = Extract<Moment, { kind: 'live' }>;

/** The kills of the game on, from each team's side, and the gold lead of team A (negative: B leads). */
export function killsOf(m: Live): { a: number; b: number; lead: number } | null {
  const g = m.game;
  if (!g) return null;
  const aRadiant = g.radiantId === m.match.a;
  return { a: aRadiant ? g.radiantKills : g.direKills, b: aRadiant ? g.direKills : g.radiantKills, lead: aRadiant ? g.goldLead : -g.goldLead };
}

export const goldText = (n: number) => `${(Math.abs(n) / 1000).toFixed(1).replace('.', ',')} tys.`;

/** "Gra 2 · 40:53", or nothing between games. */
export function useGameLine(game: LiveGame | null): string | null {
  const t = useTranslations('v9');
  return game ? `${t('start.game', { n: game.number })} · ${clockText(game.clock)}` : null;
}

/** The moment's one action: watch, sign up, prepare, or open the match or the team. */
export function useAction(m: Moment): { label: string; to?: Place; href?: string; icon?: React.ReactNode } | null {
  const t = useTranslations('v9');
  switch (m.kind) {
    case 'live': return m.watch ? { label: t('start.watch'), href: m.watch, icon: <Tv className="w-4 h-4" aria-hidden /> } : { label: t('start.details'), to: m.match.place };
    case 'next': return m.prep ? { label: t('start.prep'), to: m.prep } : { label: t('start.details'), to: m.match.place };
    case 'registration': return m.mine ? { label: t('start.yourTeamIn'), to: m.mine.place } : { label: t('start.register'), to: { kind: 'account', tab: 'register' } };
    case 'draw': return { label: t('start.signedUp'), to: { kind: 'teams' } };
    case 'champion': return null;
  }
}

/** An action as a link: outside for a stream, a place otherwise. */
export function ActionLink({ action, className, style, children }: { action: NonNullable<ReturnType<typeof useAction>>; className?: string; style?: React.CSSProperties; children?: React.ReactNode }) {
  const body = children ?? <>{action.icon}{action.label}</>;
  if (action.href) return <a href={action.href} target="_blank" rel="noopener noreferrer" className={cn(className)} style={style}>{body}</a>;
  return <PlaceLink to={action.to!} className={cn(className)} style={style}>{body}</PlaceLink>;
}
