'use client';

// Three cards of the last match played, held like a hand. A file of its own, so that Start loads the card
// game's drawing only when it comes near.

import { useLayoutEffect, useRef, useState } from 'react';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { CardFace } from '@/components/card-lab/ui';
import type { FanCard } from '../domain/games';
import { vars } from './parts';

export default function CardFan({ cards }: { cards: readonly FanCard[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setRoom(el.clientWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const w = Math.round(Math.min(178, (room || 420) / 2.5));
  return (
    <div ref={box} className="band-fan" style={{ height: w * 1.62 }}>
      <TooltipPrimitive.Provider>
        {room > 0 && cards.map((c, i) => <span key={c.id} style={{ ...vars({ '--i': i - (cards.length - 1) / 2, '--w': `${w}px` }), zIndex: i === 1 ? 2 : 1 }}><CardFace c={c} w={w} tip={false} /></span>)}
      </TooltipPrimitive.Provider>
    </div>
  );
}
