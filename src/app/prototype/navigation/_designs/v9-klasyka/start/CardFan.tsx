'use client';

// Three real cards from the last match played, held like a hand. A file of its own, so that Start loads the card
// game's drawing only when it comes near.

import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import React, { useMemo } from 'react';
import { CardFace } from '@/components/card-lab/ui';
import { buildSeriesCards, byStrength } from '@/lib/card-lab/cards';
import { useSeason } from '../../../_shared/context';
import { useBox } from '../../../_shared/pieces/basics';

export default function CardFan() {
  const season = useSeason();
  const [ref, box] = useBox<HTMLDivElement>();
  const cards = useMemo(() => {
    if (!season.hasStats) return [];
    const all = buildSeriesCards(season.model, season.format);
    const last = [...all].sort((a, b) => b.series.start - a.series.start)[0]?.series.matchId;
    const best = all.filter((c) => c.series.matchId === last).sort((a, b) => byStrength(a, b));
    const list = best.filter((c, i) => best.findIndex((x) => x.pid === c.pid) === i);
    return [list[1], list[0], list[2]].filter(Boolean);
  }, [season]);
  const w = Math.round(Math.min(178, (box.w || 420) / 2.5));
  return (
    <div ref={ref} className="sb-fan" style={{ height: w * 1.62 }}>
      <TooltipPrimitive.Provider>{box.w > 0 && cards.map((c, i) => <span key={c.id} style={{ ['--i' as string]: i - (cards.length - 1) / 2, ['--w' as string]: `${w}px`, zIndex: i === 1 ? 2 : 1 }}><CardFace c={c} w={w} tip={false} /></span>)}</TooltipPrimitive.Provider>
    </div>
  );
}
