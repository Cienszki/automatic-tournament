'use client';

// The talent tree: the tournament's own things, two to a level, as the game draws its talents.
// Regulamin, Nagrody, Prywatność, the other editions, Discord and the other channels, the sponsor.

import { useTranslations } from 'next-intl';
import React from 'react';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import type { Place } from '../../_shared/places';
import { Sponsors, useSocialLinks } from '../../_shared/pieces/links';
import { t as shared } from '../../_shared/text';
import { DARK } from './Hud';

type Leaf = { label: string; to?: Place; href?: string; Icon?: React.ComponentType<React.SVGProps<SVGSVGElement>> };

export function Talents({ open, onClose, className }: { open: boolean; onClose: () => void; className?: string }) {
  const t = useTranslations('v4');
  const season = useSeason();
  const social = useSocialLinks();
  const leaves: Leaf[] = [
    { label: shared('places.rules'), to: { kind: 'rules' } },
    ...(season.has.prizes ? [{ label: shared('places.prizes'), to: { kind: 'prizes' } as Place }] : []),
    { label: shared('places.privacy'), to: { kind: 'privacy' } },
    ...(season.has.otherEditions ? [{ label: shared('places.editions'), to: { kind: 'editions' } as Place }] : []),
    ...social.map((s) => ({ label: s.name, href: s.href, Icon: s.Icon })),
  ];
  const rows: [Leaf, Leaf | null][] = [];
  for (let i = 0; i < leaves.length; i += 2) rows.push([leaves[i], leaves[i + 1] ?? null]);
  const levels = [10, 15, 20, 25, 30];
  const leaf = (l: Leaf | null, right: boolean) => {
    if (!l) return <span />;
    const inner = <>{l.Icon && <l.Icon width={15} height={15} className="shrink-0 opacity-80" />}<span className="truncate">{l.label}</span></>;
    const cls = `hud-press flex items-center gap-2 h-10 px-3 text-[13px] font-semibold hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#e7c35a] ${right ? '' : 'flex-row-reverse text-right'}`;
    return l.to ? <PlaceLink to={l.to} className={cls}>{inner}</PlaceLink> : <a href={l.href} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>;
  };
  if (!open) return null;
  return (
    <div role="dialog" aria-label={t('talents.title')} className={`hud-pop ${className ?? ''}`} style={DARK}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); } }}>
      <ol className="flex flex-col-reverse">
        {rows.map(([a, b], i) => (
          <li key={i} className="grid grid-cols-[1fr_44px_1fr] items-center" style={{ borderTop: '1px solid rgba(255,255,255,.08)' }}>
            {leaf(a, false)}
            <span className="mx-auto grid place-items-center w-8 h-8 rounded-full text-[12px] font-bold tabular-nums" style={{ background: '#0b0b0f', boxShadow: '0 0 0 1px #8a6a12', color: '#e7c35a' }}>{levels[i] ?? ''}</span>
            {leaf(b, true)}
          </li>
        ))}
      </ol>
      <div className="flex justify-center py-2" style={{ borderTop: '1px solid rgba(255,255,255,.08)' }}><Sponsors height={30} /></div>
    </div>
  );
}
