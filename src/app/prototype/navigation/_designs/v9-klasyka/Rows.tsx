'use client';

// The second row: a section's own index, made of its content. Tabela: the groups and the bracket.
// Statystyki: the categories, each with its pages. Terminarz and Drużyny draw their rounds and
// crests in the page itself, as the live site does; Start has none. On a phone a row is a strip
// you swipe. In a side column (v10) the same items stand under their word instead.

import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { groupColor } from '../../_shared/pieces/GroupTable';
import { pathOf, type Place } from '../../_shared/places';
import { categories, categoryOf, same, statsOrder, tableItems, wordOf, type Category } from './model';
import { menuRow, Panel, usePopover } from './Popover';

/** Keeps the chosen item of a strip in view, in its middle; the first time without motion. */
export function useCentered(ref: React.RefObject<HTMLElement>, key: string) {
  const smooth = useRef(false);
  useLayoutEffect(() => {
    const box = ref.current;
    const el = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!box || !el) return;
    const left = el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2;
    box.scrollTo({ left, behavior: smooth.current ? 'smooth' : 'auto' });
    smooth.current = true;
  }, [ref, key]);
}

const item = 'v9-tab relative shrink-0 h-full inline-flex items-center px-3 text-[13.5px] whitespace-nowrap outline-none';

// -- Tabela ----------------------------------------------------------------------------------------

function TableRow({ here }: { here: Place }) {
  const season = useSeason();
  const strip = useRef<HTMLDivElement>(null);
  const items = tableItems(season);
  useCentered(strip, pathOf(here));
  if (items.length < 2) return null;
  return (
    <div ref={strip} className="v9-strip h-full overflow-x-auto nav-noscroll">
      <div className="flex items-stretch h-full w-max mx-auto">
        {items.map((x) => {
          const group = x.place.kind === 'group' ? season.table(x.place.id)?.group : null;
          const color = group && season.has.divisions ? groupColor(group, true) : null;
          return (
            <PlaceLink key={pathOf(x.place)} to={x.place} aria-current={same(x.place, here) ? 'page' : undefined} className={cn(item, 'gap-2 px-4')}>
              {color && <span aria-hidden className="w-2 h-2 rotate-45" style={{ background: color }} />}
              {x.label}
            </PlaceLink>
          );
        })}
      </div>
    </div>
  );
}

// -- Statystyki ------------------------------------------------------------------------------------

/** On a phone the row is a strip that clips; its menus are drawn over the page instead. */
function usePhone(): boolean {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(max-width: 1023px)');
    const set = () => setPhone(q.matches);
    set();
    q.addEventListener('change', set);
    return () => q.removeEventListener('change', set);
  }, []);
  return phone;
}

function CategoryMenu({ category, current, here }: { category: Category; current: boolean; here: Place }) {
  const t = useTranslations('v9');
  const pop = usePopover();
  const phone = usePhone();
  const name = t(`stats.categories.${category.id}`);
  const timer = useRef(0);
  if (category.pages.length === 1) {
    return <PlaceLink to={category.pages[0].place} aria-current={current ? 'page' : undefined} className={item}>{name}</PlaceLink>;
  }
  const hover = (open: boolean) => (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => pop.setOpen(open), open ? 140 : 220);
  };
  return (
    <div ref={pop.box} className="relative h-full" onPointerEnter={hover(true)} onPointerLeave={hover(false)}>
      <button ref={pop.trigger} type="button" aria-expanded={pop.open} aria-current={current ? 'page' : undefined} onClick={pop.toggle}
        onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); pop.setOpen(true); requestAnimationFrame(() => pop.panel.current?.querySelector<HTMLElement>('a')?.focus()); } }}
        className={cn(item, 'gap-1')}>
        {name}<ChevronDown className={cn('w-3 h-3 opacity-50 transition-transform duration-200', pop.open && 'rotate-180')} aria-hidden />
      </button>
      {pop.open && (phone && pop.box.current?.closest('.v9') ? (node: React.ReactNode) => createPortal(node, pop.box.current!.closest('.v9')!) : (node: React.ReactNode) => node)(
        <Panel ref={pop.panel} aria-label={t('row.pages', { name })} className="v9-catmenu w-[min(340px,calc(100vw-16px))] py-1.5 mt-0"
          onKeyDown={(e) => {
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
            e.preventDefault();
            const links = [...(pop.panel.current?.querySelectorAll<HTMLElement>('a') ?? [])];
            const i = links.indexOf(document.activeElement as HTMLElement);
            links[(i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length]?.focus();
          }}>
          {category.pages.map((p) => (
            <PlaceLink key={pathOf(p.place)} to={p.place} onClick={() => pop.setOpen(false)} aria-current={same(p.place, here) ? 'page' : undefined} className={cn(menuRow, 'v9-menu-page flex-col !items-start !gap-0 py-2')}>
              <span className="font-semibold">{p.title}</span>
              {p.blurb && <span className="text-[12.5px] leading-snug" style={{ color: 'var(--ink-muted)' }}>{p.blurb}</span>}
            </PlaceLink>
          ))}
        </Panel>,
      )}
    </div>
  );
}

export function useStatsCategories(): Category[] {
  const season = useSeason();
  const t = useTranslations('v9');
  return useMemo(() => categories(season, t), [season, t]);
}

/** The stats place before and after this one, across the categories. */
export function useStatsNeighbours(here: Place): { prev: Category['pages'][number] | null; next: Category['pages'][number] | null } {
  const cats = useStatsCategories();
  const pages = cats.flatMap((c) => c.pages);
  const order = statsOrder(cats);
  const i = order.findIndex((p) => same(p, here));
  return { prev: i > 0 ? pages[i - 1] : null, next: i >= 0 && i < pages.length - 1 ? pages[i + 1] : null };
}

function StatsRow({ here }: { here: Place }) {
  const cats = useStatsCategories();
  const t = useTranslations('v9');
  const current = categoryOf(here);
  const { prev, next } = useStatsNeighbours(here);
  const arrow = (p: typeof prev, side: 'left' | 'right') => {
    const Icon = side === 'left' ? ChevronLeft : ChevronRight;
    const cls = 'v9-arrow h-full inline-flex items-center gap-1.5 px-2 text-[12.5px] outline-none';
    if (!p) return <span className={cn(cls, 'opacity-25')} aria-hidden><Icon className="w-4 h-4" /></span>;
    return (
      <PlaceLink to={p.place} aria-label={`${t(side === 'left' ? 'stats.prev' : 'stats.next')}: ${p.title}`} title={p.title} className={cls}>
        {side === 'left' && <Icon className="w-4 h-4 shrink-0" aria-hidden />}
        <span className="max-2xl:hidden max-w-[150px] truncate">{p.title}</span>
        {side === 'right' && <Icon className="w-4 h-4 shrink-0" aria-hidden />}
      </PlaceLink>
    );
  };
  return (
    <div className="h-full flex items-stretch min-w-0">
      <div className="max-lg:hidden flex-1 basis-0 flex justify-start">{wordOf(here) === 'stats' && arrow(prev, 'left')}</div>
      <div className="v9-strip min-w-0 h-full overflow-x-auto lg:overflow-visible nav-noscroll">
        <div className="flex items-stretch h-full w-max mx-auto">
          {cats.map((c) => <CategoryMenu key={c.id} category={c} current={c.id === current} here={here} />)}
        </div>
      </div>
      <div className="max-lg:hidden flex-1 basis-0 flex justify-end">{wordOf(here) === 'stats' && arrow(next, 'right')}</div>
    </div>
  );
}

/**
 * The row of the section of `here`; null where there is none. In a side layout on a computer the
 * column has the items, unless the page carries its own selectors (`selectors`): then Statystyki
 * keeps its row, and Tabela's stages stand in the page instead (Selectors.tsx).
 */
export function useSecondRow(here: Place, layout: 'top' | 'side', selectors = false): React.ReactNode {
  const season = useSeason();
  const phone = usePhone();
  if (layout === 'side' && !phone && !selectors) return null;
  switch (wordOf(here)) {
    case 'tables': return tableItems(season).length > 1 && (phone || layout === 'top') ? <TableRow here={here} /> : null;
    case 'stats': return <StatsRow here={here} />;
    default: return null;
  }
}
