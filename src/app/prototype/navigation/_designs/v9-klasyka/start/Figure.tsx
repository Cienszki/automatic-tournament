'use client';

import type { CSSProperties } from 'react';
import { getHeroData } from '@/lib/hero-mapping';
import { heroRender } from '@/lib/stats-lab/heroes';
import { RENDERS } from '../../../_shared/fixtures/renders';

const renderOf = (heroId: number) => RENDERS[getHeroData(heroId)?.name.replace('npc_dota_hero_', '') ?? ''];
/** How tall a figure is for its width. */
export function figureRatio(heroId: number): number {
  const r = renderOf(heroId);
  return r ? (r[3] - r[1]) / ((r[2] - r[0]) * (r[6] ?? 1)) : 1;
}

/** A hero's whole figure, standing on the bottom edge of its box, as large as the box lets it be (`wide`: how far past its sides). */
export function Figure({ heroId, wide = 1, w = 640 }: { heroId: number; wide?: number; w?: 640 | 1080 }) {
  const src = heroRender(heroId);
  const r = renderOf(heroId);
  if (!src || !r) return null;
  const [left, top, right, bottom, , , a = 1] = r;
  const vars = { '--bw': (right - left) / 100, '--bh': (bottom - top) / 100, '--cx': (left + right) / 200, '--b': bottom / 100, '--a': a, '--wide': wide } as CSSProperties;
  // eslint-disable-next-line @next/next/no-img-element
  return <span aria-hidden className="mn-fig" style={vars}><img src={`/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`} alt="" draggable={false} decoding="async" /></span>;
}
