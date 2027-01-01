'use client';

// The tier list as a picture to download: laid out off the screen at one size, its images through our own
// address, for a picture may not be made of another server's.

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { heroRenderOf } from '@/ui/hero-figure';
import type { Tier } from '../../../domain/views/tiers';
import type { Item, Kind } from './list';

const own = (src: string) => `/api/stats/img?u=${encodeURIComponent(src)}`;
const portrait = (hero: number) => { const name = heroRenderOf(hero)?.name; return name ? own(`https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/${name}.png`) : undefined; };
const settled = (img: HTMLImageElement) => (img.complete ? null : new Promise((done) => { img.onload = done; img.onerror = done; }));

async function save(node: HTMLElement, file: string): Promise<void> {
  const { toPng } = await import('html-to-image');
  await Promise.all([...node.querySelectorAll('img')].map(settled));
  await document.fonts?.ready;
  // A font its server does not let be read would stop the picture: then it is made with the system's.
  const url = await toPng(node, { pixelRatio: 1.25 }).catch(() => toPng(node, { pixelRatio: 1.25, skipFonts: true }));
  const link = document.createElement('a');
  link.href = url;
  link.download = file;
  link.click();
}

export interface PictureProps { rows: readonly { tier: Tier; items: Item[] }[]; kind: Kind; title: string; sub: string; file: string; site: string; onDone: () => void }

export function Picture({ rows, kind, title, sub, file, site, onDone }: PictureProps) {
  const sheet = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    let stop = false;
    const frame = requestAnimationFrame(() => { void save(sheet.current!, file).catch(() => {}).finally(() => { if (!stop) done.current(); }); });
    return () => { stop = true; cancelAnimationFrame(frame); };
  }, [file]);
  return createPortal(
    <div aria-hidden className="tier-off">
      <div ref={sheet} className="stat-colors tier-sheet">
        <div className="tier-sheet-head"><b className="font-logik-extended-bold">{title}</b><span>{sub}</span></div>
        {rows.map((r) => (
          <div key={r.tier} className="tier-sheet-row" data-tier-is={r.tier}>
            <b className="font-logik-extended-bold">{r.tier}</b>
            <span>
              {r.items.map((it) => (
                <span key={it.id} data-kind={kind}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- drawn into the picture, at once */}
                  {it.person ? (it.person.avatar && <img src={own(it.person.avatar.replace(/_medium(\.\w+)$/, '_full$1'))} alt="" />) : <img src={portrait(it.hero)} alt="" />}
                  {it.person && <i>{it.name}</i>}
                </span>
              ))}
            </span>
          </div>
        ))}
        <div className="tier-sheet-foot">{site}</div>
      </div>
    </div>, document.querySelector('.site') ?? document.body);
}
