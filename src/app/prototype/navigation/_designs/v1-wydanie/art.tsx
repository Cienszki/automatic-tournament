'use client';

// The paper's pictures. There are no photographs of these matches, so the pictures are made from what
// there is: the teams' crests in their own light, a hero's art, the bracket drawn. Each is one dark
// plate with a fine halftone, as printed.

import React from 'react';
import { cn } from '@/lib/utils';
import { useLogoColor } from '@/components/teams-section/fit';
import { useSeason } from '../../_shared/context';
import { HeroWide, TeamCrest } from '../../_shared/pieces/basics';
import type { SeasonMatch } from '../../_shared/season/season';
import type { Team } from '../../_shared/season/world';

/* eslint-disable @next/next/no-img-element -- crests are the organizers' own files */

export function Halftone({ className }: { className?: string }) {
  return <span aria-hidden className={cn('pointer-events-none absolute inset-0', className)} style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.09) 0.8px, transparent 1.3px)', backgroundSize: '4px 4px' }} />;
}

/** A team's crest, blurred into the light of its own colours. */
function Glow({ team, side }: { team: Team | null; side: 'left' | 'right' | 'full' }) {
  const color = useLogoColor(team?.logoUrl ?? undefined) ?? 'var(--accent)';
  const clip = side === 'left' ? 'polygon(0 0, 58% 0, 42% 100%, 0 100%)' : side === 'right' ? 'polygon(58% 0, 100% 0, 100% 100%, 42% 100%)' : undefined;
  return (
    <span aria-hidden className="absolute inset-0" style={{ clipPath: clip }}>
      <span className="absolute inset-0" style={{ background: `radial-gradient(ellipse 70% 90% at ${side === 'left' ? '22%' : side === 'right' ? '78%' : '50%'} 55%, color-mix(in srgb, ${color} 62%, transparent), transparent 75%)` }} />
      {team?.logoUrl && <img src={team.logoUrl} alt="" className="absolute h-[160%] w-1/2 object-cover opacity-40" style={{ top: '-30%', left: side === 'right' ? '50%' : side === 'left' ? '0' : '25%', filter: 'blur(38px) saturate(1.5)' }} />}
    </span>
  );
}

/** Two teams before or during their match: their crests apart, the seam between them. */
export function VersusPhoto({ match, center, className }: { match: SeasonMatch; center?: React.ReactNode; className?: string }) {
  const season = useSeason();
  const a = season.team(match.a);
  const b = season.team(match.b);
  return (
    <div className={cn('relative overflow-hidden text-white', className)} style={{ background: '#0b0b10' }}>
      <Glow team={a} side="left" />
      <Glow team={b} side="right" />
      <svg aria-hidden className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <line x1="58" y1="0" x2="42" y2="100" stroke="rgba(255,255,255,.55)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      </svg>
      <Halftone />
      <span className="absolute inset-y-0 left-0 w-[46%] grid place-items-center transition-transform duration-500 ease-out group-hover:translate-x-[5%]">
        <TeamCrest team={a} size={200} className="!w-[min(50%,24vh)] !h-auto aspect-square drop-shadow-[0_18px_40px_rgba(0,0,0,.65)]" />
      </span>
      <span className="absolute inset-y-0 right-0 w-[46%] grid place-items-center transition-transform duration-500 ease-out group-hover:-translate-x-[5%]">
        <TeamCrest team={b} size={200} className="!w-[min(50%,24vh)] !h-auto aspect-square drop-shadow-[0_18px_40px_rgba(0,0,0,.65)]" />
      </span>
      {center && <span className="absolute inset-0 grid place-items-center pointer-events-none">{center}</span>}
    </div>
  );
}

/** One team, alone in its light: the champion. */
export function CrestPhoto({ team, className, children }: { team: Team; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn('relative overflow-hidden text-white', className)} style={{ background: '#0b0b10' }}>
      <Glow team={team} side="full" />
      <span aria-hidden className="absolute inset-0" style={{ background: 'repeating-conic-gradient(from 0deg at 50% 60%, rgba(255,255,255,.07) 0deg 4deg, transparent 4deg 14deg)' }} />
      <Halftone />
      <span className="absolute inset-0 grid place-items-center transition-transform duration-700 ease-out group-hover:scale-[1.04]">
        <TeamCrest team={team} size={260} className="!w-[min(44%,42vh)] !h-auto aspect-square drop-shadow-[0_24px_50px_rgba(0,0,0,.7)]" />
      </span>
      {children}
    </div>
  );
}

/** A hero's art, darkened, as the picture of a record. */
export function HeroPhoto({ heroId, className, children }: { heroId: number; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn('relative overflow-hidden text-white', className)} style={{ background: '#0b0b10' }}>
      {heroId > 0 && <HeroWide heroId={heroId} width="100%" className="absolute inset-0 h-full transition-transform duration-700 ease-out group-hover:scale-105" style={{ aspectRatio: 'auto', height: '100%' }} />}
      <span aria-hidden className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(0,0,0,.82), rgba(0,0,0,.25) 70%)' }} />
      <Halftone />
      {children}
    </div>
  );
}

/** The last rounds of the bracket, drawn: who still plays for the title, and the match that is next. */
export function BracketPhoto({ next, className }: { next: SeasonMatch; className?: string }) {
  const season = useSeason();
  const final = season.bracket.find((m) => !m.nextWinner && m.side !== 'third_place');
  if (!final) return <VersusPhoto match={next} className={className} />;
  const into = (id: string) => season.bracket.filter((m) => m.nextWinner?.matchId === id && m.status !== 'bye').sort((x, y) => (x.side === 'lower' ? 1 : 0) - (y.side === 'lower' ? 1 : 0) || x.position - y.position);
  const two = into(final.id).slice(0, 2);
  const four = two.flatMap((m) => into(m.id).slice(0, 2));
  const cols: { m: SeasonMatch; x: number; y: number }[] = [
    ...four.map((m, i) => ({ m, x: 16, y: four.length === 4 ? 14 + i * 24 : 25 + i * 50 })),
    ...two.map((m, i) => ({ m, x: 50, y: two.length === 2 ? 27 + i * 46 : 50 })),
    { m: final, x: 84, y: 50 },
  ];
  const at = new Map(cols.map((c) => [c.m.id, c]));
  return (
    <div className={cn('relative overflow-hidden text-white', className)} style={{ background: '#0b0b10' }}>
      <span aria-hidden className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 60% 80% at 84% 50%, color-mix(in srgb, var(--accent) 45%, transparent), transparent 70%)' }} />
      <svg aria-hidden className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {cols.flatMap((c) => {
          const to = c.m.nextWinner && at.get(c.m.nextWinner.matchId);
          if (!to) return [];
          const mid = (c.x + to.x) / 2;
          return [<path key={c.m.id} d={`M ${c.x + 9} ${c.y} H ${mid} V ${to.y} H ${to.x - 9}`} fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />];
        })}
      </svg>
      <Halftone />
      {cols.map(({ m, x, y }) => <Node key={m.id} m={m} x={x} y={y} on={m.id === next.id} />)}
    </div>
  );
}

function Node({ m, x, y, on }: { m: SeasonMatch; x: number; y: number; on: boolean }) {
  const season = useSeason();
  const side = (s: 'a' | 'b') => {
    const team = season.team(m[s]);
    const lost = m.status === 'done' && m.winnerId !== null && m.winnerId !== m[s];
    return <TeamCrest team={team} size={44} className={cn('!w-[clamp(26px,3.4vw,56px)] !h-auto aspect-square transition-opacity', lost && 'opacity-30')} />;
  };
  return (
    <span className="absolute flex items-center gap-[0.6vw] -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
      {on && <span aria-hidden className="absolute -inset-3 rounded-full" style={{ boxShadow: '0 0 0 2px var(--accent), 0 0 40px color-mix(in srgb, var(--accent) 70%, transparent)' }} />}
      {side('a')}
      <span className="font-logik-extended-bold tabular-nums text-[clamp(11px,1.1vw,18px)] text-white/85">{m.scoreA !== null ? `${m.scoreA}:${m.scoreB}` : '–'}</span>
      {side('b')}
    </span>
  );
}
