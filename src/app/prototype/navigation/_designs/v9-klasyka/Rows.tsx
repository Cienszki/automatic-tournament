'use client';

// The second row: each section's own index, made of its content. Drużyny: every crest. Terminarz:
// the days or rounds. Tabela: the groups and the bracket. Statystyki: the categories, each with its
// pages. Start has none. On a phone every row is a strip you swipe.

import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
import { useMyTeam, useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { TeamCrest } from '../../_shared/pieces/basics';
import { groupColor } from '../../_shared/pieces/GroupTable';
import { pathOf, type Place } from '../../_shared/places';
import type { Season } from '../../_shared/season/season';
import { categories, categoryOf, same, statsOrder, tableItems, wordOf, type Category } from './model';
import { menuRow, Panel, usePopover } from './Popover';

/** Keeps the chosen item of a strip in view, in its middle; the first time without motion. */
function useCentered(ref: React.RefObject<HTMLElement>, key: string) {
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

// -- Drużyny ---------------------------------------------------------------------------------------

function CrestRow({ here }: { here: Place }) {
  const season = useSeason();
  const nav = useNav();
  const mine = useMyTeam()?.id;
  const strip = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ name: string; x: number } | null>(null);
  const current = here.kind === 'team' ? season.team(here.id)?.id : here.kind === 'player' ? season.team(here.team)?.id : null;
  const tab = nav.query('tab');
  useCentered(strip, current ?? '');
  const show = (e: React.SyntheticEvent<HTMLAnchorElement>, name: string) => {
    const box = strip.current!.parentElement!.getBoundingClientRect();
    const r = e.currentTarget.getBoundingClientRect();
    setTip({ name, x: r.left + r.width / 2 - box.left });
  };
  // On a computer every crest fits in one row: as large as 40 px, smaller only when there are many teams.
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = strip.current;
    if (!el) return;
    const set = () => setWidth(el.clientWidth);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const cell = width ? Math.max(38, Math.min(58, Math.floor(width / Math.max(1, season.teams.length)))) : 58;
  const size = Math.min(40, cell - 8);
  return (
    <div className="relative h-full min-w-0" onPointerLeave={() => setTip(null)} style={{ ['--v9-cell' as string]: `${cell}px`, ['--v9-crest' as string]: `${size}px` }}>
      <div ref={strip} className="v9-strip h-full flex items-stretch overflow-x-auto nav-noscroll" onScroll={() => setTip(null)}>
        <div className="flex items-stretch mx-auto">
          {season.teams.map((x) => (
            <PlaceLink key={x.id} to={x.place} query={tab ? { tab } : undefined} data-v9-crest="" aria-label={x.name} aria-current={x.id === current ? 'page' : undefined}
              onPointerEnter={(e) => show(e, x.name)} onFocus={(e) => show(e, x.name)} onBlur={() => setTip(null)}
              className="v9-crest relative shrink-0 w-11 h-full grid place-items-center outline-none">
              <TeamCrest team={x} size={28} className="transition-[opacity,transform] duration-200" />
              {x.id === mine && <span aria-hidden className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full z-[1]" style={{ background: 'var(--accent)' }} />}
            </PlaceLink>
          ))}
        </div>
      </div>
      {tip && <span role="tooltip" className="v9-tip absolute top-full mt-1.5 -translate-x-1/2 z-20 px-2.5 py-1 text-[12.5px] font-semibold whitespace-nowrap pointer-events-none" style={{ left: tip.x }}>{tip.name}</span>}
    </div>
  );
}

// -- Terminarz -------------------------------------------------------------------------------------

function unitIndexOf(season: Season, here: Place): number {
  if (here.kind === 'schedule' && here.unit) return season.units.findIndex((u) => u.key === here.unit);
  if (here.kind === 'match') { const m = season.match(here.id); const u = m ? season.unitOf(m) : null; return u ? season.units.indexOf(u) : season.unitIndex; }
  return season.unitIndex;
}

function UnitRow({ here }: { here: Place }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const strip = useRef<HTMLDivElement>(null);
  const units = season.units;
  const at = unitIndexOf(season, here);
  const today = season.unitIndex;
  useCentered(strip, String(at));
  if (!units.length) return null;
  const arrow = (i: number, side: 'left' | 'right') => {
    const u = units[i];
    const Icon = side === 'left' ? ChevronLeft : ChevronRight;
    const cls = 'v9-arrow shrink-0 w-9 h-full inline-flex items-center justify-center outline-none';
    if (!u) return <span className={cn(cls, 'opacity-25')} aria-hidden><Icon className="w-4 h-4" /></span>;
    return <PlaceLink to={u.place} aria-label={`${t(side === 'left' ? 'row.earlier' : 'row.later')}: ${u.label}`} title={u.label} className={cls}><Icon className="w-4 h-4" aria-hidden /></PlaceLink>;
  };
  return (
    <div className="h-full flex items-stretch min-w-0">
      <span className="max-lg:hidden">{arrow(at - 1, 'left')}</span>
      <div ref={strip} className="v9-strip flex-1 min-w-0 h-full overflow-x-auto nav-noscroll">
        <div className="flex items-stretch h-full w-max mx-auto">
          {units.map((u, i) => {
            const first = i === 0 || units[i - 1].group !== u.group;
            const live = u.matches.some((m) => m.status === 'live');
            const done = u.matches.length > 0 && u.matches.every((m) => m.status === 'done' || m.status === 'bye');
            return (
              <React.Fragment key={u.key}>
                {first && <span className={cn('shrink-0 self-center pr-2 text-[10.5px] uppercase tracking-[0.14em] whitespace-nowrap', i > 0 && 'pl-4 ml-2')} style={{ color: 'var(--ink-muted)', borderLeft: i > 0 ? '1px solid var(--line)' : undefined }}>{u.group}</span>}
                <PlaceLink to={u.place} title={u.label} aria-current={i === at ? 'page' : undefined} className={cn(item, 'v9-unit flex-col justify-center !items-center px-2.5 min-w-[44px]')}>
                  <span className="text-[10px] leading-none uppercase tracking-[0.08em] h-[11px]" style={{ color: i === today ? 'var(--mark)' : 'var(--ink-muted)' }}>{i === today ? t('row.today') : u.shortSub ?? ''}</span>
                  <span className={cn('mt-1 leading-none tabular-nums font-semibold text-[14px]', done && i !== at && 'opacity-60')}>{u.short}</span>
                  {live && <span aria-hidden className="nav-live-dot absolute top-2 right-1 w-1.5 h-1.5 rounded-full" style={{ background: 'var(--live)' }} />}
                </PlaceLink>
              </React.Fragment>
            );
          })}
        </div>
      </div>
      <span className="max-lg:hidden">{arrow(at + 1, 'right')}</span>
    </div>
  );
}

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

/** The row of the section of `here`; null where there is none (Start, the places beside the five). */
export function useSecondRow(here: Place): React.ReactNode {
  const season = useSeason();
  switch (wordOf(here)) {
    case 'teams': return season.teams.length ? <CrestRow here={here} /> : null;
    case 'schedule': return season.units.length ? <UnitRow here={here} /> : null;
    case 'tables': return tableItems(season).length > 1 ? <TableRow here={here} /> : null;
    case 'stats': return <StatsRow here={here} />;
    default: return null;
  }
}
