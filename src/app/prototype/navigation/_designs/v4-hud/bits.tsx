'use client';

// Small pieces of the HUD: icons made of the season's own pictures (a hero, a crest), the cooldown.

import React from 'react';
import { heroImg } from '@/lib/stats-lab/heroes';
import { TeamCrest } from '../../_shared/pieces/basics';
import type { Team } from '../../_shared/season/world';

/* eslint-disable @next/next/no-img-element -- the game's own art */

/** A hero's art cut square, as an ability icon. */
export function HeroIcon({ heroId }: { heroId: number }) {
  const src = heroImg(heroId);
  return src ? <img src={src} alt="" draggable={false} className="h-full w-full object-cover" style={{ objectPosition: '50% 30%' }} /> : null;
}

/** A crest on the theme's dark, as an ability icon. */
export function TeamCrestIcon({ team }: { team: Pick<Team, 'name' | 'logoUrl' | 'tag'> | null }) {
  return <span className="grid h-full w-full place-items-center" style={{ background: 'radial-gradient(circle at 50% 40%, color-mix(in srgb, var(--accent) 35%, #1a1a22), #0b0b10)' }}><TeamCrest team={team} size={64} className="!w-[78%] !h-[78%]" /></span>;
}

/** The clock of a cooldown: the dark wedge that is left, sweeping clockwise as time passes. */
export function Cooldown({ share }: { share: number }) {
  if (share <= 0) return null;
  const deg = Math.round(share * 360);
  return (
    <span aria-hidden className="absolute inset-0 pointer-events-none" style={{ background: `conic-gradient(from 0deg, transparent 0deg ${360 - deg}deg, rgba(0,0,0,.72) ${360 - deg}deg 360deg)` }} />
  );
}
