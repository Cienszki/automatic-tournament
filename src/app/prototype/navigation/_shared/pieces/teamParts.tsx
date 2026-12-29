'use client';

// The small parts the team page and the player's panel share: a role's icon, a row of heroes.

import { Eye, HandHelping, Shield, Sparkles, Swords } from 'lucide-react';
import React from 'react';
import { cn } from '@/lib/utils';
import { heroName } from '@/lib/stats-lab/heroes';
import { t } from '../text';
import { HeroWide } from './basics';
import { pct } from './teamNumbers';
import { Tip, TipText } from './tip';

const ROLE_ICON: Record<string, React.ComponentType<{ className?: string }>> = { Carry: Swords, Mid: Sparkles, Offlane: Shield, 'Soft Support': HandHelping, 'Hard Support': Eye };
/** `plain`: the role's name stands beside it, so it needs no note. */
export function RoleIcon({ role, className, plain }: { role: string | null; className?: string; plain?: boolean }) {
  const Icon = role ? ROLE_ICON[role] : undefined;
  if (!Icon) return <span className={cn('w-4 h-4 inline-block', className)} />;
  return <Tip passive tip={plain ? null : <TipText title={role!} />} className="inline-flex"><Icon className={cn('w-4 h-4', className)} aria-hidden />{!plain && <span className="sr-only">{role}</span>}</Tip>;
}

export interface HeroItem { heroId: number; n: number; wins?: number; /** What the number means, when it is not games with their wins. */ note?: string }
/** Five heroes with a number each; `height`: portraits as tall as the room gives, else wide ones. */
export function HeroStrip({ title, items, height }: { title: string; items: HeroItem[]; height?: number | null }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="text-[12.5px] mb-1.5" style={{ color: 'var(--ink-muted)' }}>{title}</p>
      <div className="grid grid-cols-5 gap-1.5">
        {items.slice(0, 5).map((h) => (
          <Tip key={h.heroId} className="relative block overflow-hidden" tip={<TipText title={heroName(h.heroId)}>{h.note ?? (h.wins === undefined ? null : t('teamPage.heroTip', { n: h.n, wr: pct(h.wins / Math.max(1, h.n)) }))}</TipText>}>
            <HeroWide heroId={h.heroId} width="100%" className="block" style={height ? { height, aspectRatio: 'auto', width: '100%' } : undefined} />
            <span className={cn('absolute bottom-0 right-0 font-bold bg-black/75 text-white tabular-nums', height && height > 80 ? 'text-[13px] px-1.5 py-0.5' : 'text-[11px] px-1')}>{h.n}</span>
          </Tip>
        ))}
      </div>
    </div>
  );
}
