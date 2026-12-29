'use client';

// A team's logo set into a slanted space, edge to edge: a photo fills it, a drawn logo stands whole on
// its own background colour, which runs on to the slanted edges. Put it in a box that is already leaning
// 16 degrees (`skewX(-16deg)`, overflow hidden) and exactly `w` by `h`.

import React, { useState } from 'react';
import { crestInfo, crestSrc } from '../fixtures/crests';
import type { Team } from '../season/world';

const TAN = Math.tan((16 * Math.PI) / 180);

export function CrestFill({ team, w, h, big }: { team: Team; w: number; h: number; big?: boolean }) {
  const [failed, setFailed] = useState(false);
  const { a = 1, bg, u, y } = crestInfo(team);
  const lean = TAN * h;
  const W = w + lean;
  let img: React.CSSProperties;
  if (bg !== undefined && u && y) {
    // As large as the drawing goes between the two slanted edges.
    const s = Math.min((w * (big ? 0.88 : 1.02)) / (u[1] - u[0]), (h * 0.94) / (y[1] - y[0]));
    const top = h / 2 - s * ((y[0] + y[1]) / 2);
    img = { width: s, height: s / a, top, left: lean + w / 2 - s * ((u[0] + u[1]) / 2) - TAN * top };
  } else {
    img = { width: '100%', height: '100%', left: 0, top: 0, objectFit: 'cover' };
  }
  const pic = (src: string, key: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={key} src={src} alt="" draggable={false} decoding={key === 's' ? 'sync' : 'async'} onError={() => setFailed(true)} className="absolute max-w-none select-none" style={img} />
  );
  const shown = team.logoUrl && !failed;
  return (
    <span aria-hidden className="absolute inset-0 overflow-hidden" style={{ background: shown ? bg || 'rgba(0,0,0,.28)' : 'rgba(0,0,0,.28)' }}>
      <span className="absolute inset-y-0" style={{ left: -lean / 2, width: W, transform: 'skewX(16deg)' }}>
        {/* The small file first (the stripe had it already), the large one over it when it comes. */}
        {shown ? <>{pic(crestSrc(team.logoUrl!), 's')}{big && pic(crestSrc(team.logoUrl!, true), 'b')}</>
          : <span className="absolute inset-0 grid place-items-center font-logik-extended-bold uppercase" style={{ fontSize: Math.min(h * 0.34, w * 0.36), color: 'rgba(255,255,255,.85)' }}>{(team.tag || team.name).slice(0, 3)}</span>}
      </span>
    </span>
  );
}
