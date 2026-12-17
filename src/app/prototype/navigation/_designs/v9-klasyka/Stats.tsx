'use client';

// A stats page: a quiet heading with its category, ← → to its neighbours (on a phone here; on a
// computer they stand in the second row, or here too when there is none), then the live page itself.

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { PAGE_BY_ID, pageTitle } from '@/components/stats-hub/catalog';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { StatsPageScreen } from '../../_shared/screens/StatsScreens';
import { categoryOf } from './model';
import { useStatsNeighbours } from './Rows';

export function StatsPage({ id, arrows = 'phone' }: { id: string; arrows?: 'phone' | 'always' }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const page = PAGE_BY_ID.get(id);
  const category = categoryOf({ kind: 'stats-page', id });
  const { prev, next } = useStatsNeighbours({ kind: 'stats-page', id });
  const arrow = (p: typeof prev, side: 'left' | 'right') => {
    const Icon = side === 'left' ? ChevronLeft : ChevronRight;
    const cls = 'w-10 h-10 inline-flex items-center justify-center rounded-full';
    return p ? <PlaceLink to={p.place} aria-label={`${t(side === 'left' ? 'stats.prev' : 'stats.next')}: ${p.title}`} className={cn(cls, 'hover:bg-[var(--wash)]')} style={{ border: '1px solid var(--line)' }}><Icon className="w-4 h-4" aria-hidden /></PlaceLink> : <span className={cn(cls, 'opacity-25')} aria-hidden><Icon className="w-4 h-4" /></span>;
  };
  return (
    <div className="h-full flex flex-col">
      {page && (
        <header className="v9-gutter shrink-0 flex items-end gap-3 pt-5 pb-3">
          <div className="min-w-0 flex-1">
            {category && t(`stats.categories.${category}`) !== pageTitle(page, season.format) && <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: 'var(--ink-muted)' }}>{t(`stats.categories.${category}`)}</p>}
            <h1 data-screen-title tabIndex={-1} className="font-logik-extended-bold uppercase text-[22px] sm:text-[26px] leading-tight mt-1 [overflow-wrap:anywhere]" style={{ color: 'var(--ink-title)' }}>{pageTitle(page, season.format)}</h1>
          </div>
          <span className={cn('flex gap-2 shrink-0', arrows === 'phone' && 'lg:hidden')}>{arrow(prev, 'left')}{arrow(next, 'right')}</span>
        </header>
      )}
      <div className="flex-1 min-h-0"><StatsPageScreen id={id} title={false} /></div>
    </div>
  );
}
