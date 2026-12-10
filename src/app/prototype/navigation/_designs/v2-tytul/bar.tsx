'use client';

// The title: the path of words of the current place, the last one large. Each word unfolds its own
// neighbours; the arrows beside it step to the previous and next sibling. On match day the live
// score stands beside it as a word, before the season the registration.

import { ChevronDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useLayoutEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { usePersona, useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { LiveDot, TeamCrest } from '../../_shared/pieces/basics';
import { TournamentLogo } from '../../_shared/pieces/links';
import { Countdown } from '../../_shared/pieces/matches';
import { samePlace, type Place } from '../../_shared/places';
import { fitLine } from './parts';
import type { Arrow } from './stage';
import type { Crumb, Word } from './words';

interface Props {
  root: Word | null;
  crumbs: Crumb[];
  hidden: boolean;
  phone: boolean;
  height: number;
  open: boolean;
  enter: 'right' | 'left' | null;
  prev: Place | null;
  next: Place | null;
  lead: Word | null;
  unfold: (level: number) => void;
  search: () => void;
  arrow: React.MutableRefObject<Arrow>;
  choose: () => void;
  /** The phone's strip with the live match or registration (not where the screen shows it itself). */
  strip: boolean;
}

/** Live score or registration: one action from everywhere. */
function StateWord({ lead, hidden, phone, choose }: { lead: Word | null; hidden: boolean; phone: boolean; choose: () => void }) {
  const season = useSeason();
  const persona = usePersona();
  const nav = useNav();
  if (!lead || samePlace(lead.place, nav.place)) return null;
  const live = lead.live ? season.liveMatch : null;
  const reg = season.registrationOpen && !persona.team;
  if (!live && !reg) return null;
  const tag = (id: string | null) => season.team(id)?.name ?? '';
  return (
    <PlaceLink to={lead.place} onClick={choose} className={cn('tt-k inline-flex items-center gap-2.5 min-w-0 whitespace-nowrap hover:opacity-90', phone ? 'text-[14px]' : 'text-[clamp(13px,1.1vw,20px)]')} style={{ color: 'var(--ink)' }}>
      {live && <LiveDot />}
      <span className="font-logik-extended-bold uppercase" style={{ color: 'var(--mark)' }}><span data-w="lead" data-on={hidden ? undefined : ''}>{lead.label}</span></span>
      {live && <span className="inline-flex items-center gap-2 tabular-nums shrink-0" title={`${tag(live.a)} – ${tag(live.b)}`}><TeamCrest team={season.team(live.a)} size={phone ? 20 : 24} alt={tag(live.a)} /><b style={{ color: 'var(--ink-heading)' }}>{live.scoreA ?? 0}:{live.scoreB ?? 0}</b><TeamCrest team={season.team(live.b)} size={phone ? 20 : 24} alt={tag(live.b)} /></span>}
      {reg && <Countdown to={season.registration.closes} className="tabular-nums" />}
    </PlaceLink>
  );
}

export function Bar(p: Props) {
  const tt = useTranslations('v2');
  const h1 = useRef<HTMLHeadingElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const { root, crumbs, phone, height } = p;
  const last = crumbs.at(-1) ?? null;
  const big = phone ? Math.min(30, height * 0.5) : Math.round(height * 0.56);
  const sig = `${root?.key}|${crumbs.map((c) => c.key).join('|')}|${big}`;
  useLayoutEffect(() => {
    const el = h1.current;
    const box = holder.current;
    if (!el || !box) return;
    const fit = () => fitLine(el, box.clientWidth - (phone ? 120 : 140), big, phone ? 14 : 18);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [sig, big, phone]);

  const arrowLink = (to: Place | null, dir: 'prev' | 'next') => {
    const Icon = dir === 'prev' ? ChevronLeft : ChevronRight;
    const cls = cn('shrink-0 grid place-items-center rounded-full', phone ? 'w-11 h-11' : 'w-12 h-12');
    if (!to) return <span className={cls} aria-hidden />;
    return (
      <PlaceLink to={to} onClick={() => { p.arrow.current = dir; p.choose(); }} aria-label={tt(dir)} title={tt(dir)} className={cn(cls, 'tt-k hover:bg-[var(--wash)] transition-opacity', p.hidden && 'opacity-0 pointer-events-none')} style={{ color: 'var(--ink-heading)' }}>
        <Icon className={phone ? 'w-5 h-5' : 'w-6 h-6'} aria-hidden />
      </PlaceLink>
    );
  };

  const word = (key: string, label: string, small: boolean, level: number, enter: boolean) => (
    <button type="button" onClick={() => p.unfold(level)} aria-expanded={p.open} className="tt-k shrink-0 outline-none" title={label}>
      <span className={cn('tt-crumb font-logik-extended-bold uppercase transition-colors', small ? 'tt-small' : '', enter && p.enter === 'right' && 'tt-enter-right', enter && p.enter === 'left' && 'tt-enter-left')}
        style={{ fontSize: small ? '0.4em' : '1em', color: small ? undefined : 'var(--ink-title)', letterSpacing: '-0.01em' }}>
        <span data-w={key} data-on={p.hidden ? undefined : ''}>{label}</span>
      </span>
    </button>
  );

  const heading = (
      <h1 ref={h1} data-screen-title tabIndex={-1} className="tt-title flex items-baseline gap-[0.22em] whitespace-nowrap" data-hidden={p.hidden} style={{ fontSize: big, lineHeight: 1 }}>
        {!phone && (
          <PlaceLink to={{ kind: 'start' }} onClick={p.choose} className={cn('tt-k self-center shrink-0 w-11 h-11 -my-2 grid place-items-center rounded-full opacity-80 hover:opacity-100 hover:bg-[var(--wash)] transition-opacity', p.hidden && 'opacity-0 pointer-events-none')} aria-label={tt('home')} title={tt('home')}>
            <TournamentLogo kind="organizer" height={Math.max(26, Math.round(big * 0.5))} className="rounded-full" />
          </PlaceLink>
        )}
        {root && word(root.key, root.label, crumbs.length > 0, 1, false)}
        {crumbs.map((c, i) => (
          <React.Fragment key={c.key}>
            <span aria-hidden className="tt-small" style={{ fontSize: '0.4em', opacity: p.hidden ? 0 : 0.6 }}>/</span>
            {word(c.key, c.label, i < crumbs.length - 1, c.level, c === last)}
          </React.Fragment>
        ))}
        <ChevronDown aria-hidden className={cn('self-center shrink-0 transition-transform duration-300', p.open && 'rotate-180', p.hidden && 'opacity-0')} style={{ width: '0.36em', height: '0.36em', color: 'var(--ink-muted)' }} />
      </h1>
  );
  // The arrows stand right beside the title, whatever its width.
  const title = (
    <div ref={holder} className="min-w-0 flex-1 flex items-center justify-center gap-4">
      {arrowLink(p.prev, 'prev')}
      <div className="min-w-0 flex justify-center">{heading}</div>
      {arrowLink(p.next, 'next')}
    </div>
  );

  if (phone) {
    return (
      <header className="fixed inset-x-0 bottom-0 z-[7]" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)', background: 'color-mix(in srgb, var(--surface) 92%, transparent)', borderTop: '1px solid var(--line)' }}>
        <div className="flex items-center justify-center h-9 px-3" style={{ borderBottom: '1px solid var(--line)', display: p.strip ? undefined : 'none' }}>
          <StateWord lead={p.lead} hidden={p.hidden} phone choose={p.choose} />
        </div>
        <div className="flex items-center px-1" style={{ height }}>
          {title}
        </div>
      </header>
    );
  }
  return (
    <header className="fixed inset-x-0 top-0 z-[7] grid grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)_minmax(0,1fr)] gap-4 items-center px-[clamp(12px,2vw,40px)]" style={{ height }}>
      <div />
      <div className="min-w-0 flex items-center">{title}</div>
      <div className="flex items-center justify-end gap-4 min-w-0">
        <StateWord lead={p.lead} hidden={p.hidden} phone={false} choose={p.choose} />
        <button type="button" onClick={p.search} aria-label={tt('searchLabel')} title={tt('searchLabel')} className="tt-k shrink-0 w-11 h-11 grid place-items-center rounded-full hover:bg-[var(--wash)]" style={{ color: 'var(--ink-muted)' }}>
          <Search className="w-5 h-5" aria-hidden />
        </button>
      </div>
    </header>
  );
}
