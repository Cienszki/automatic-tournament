'use client';

// Start: one composed first screen (the organizer's media, title, description, the links row and the
// moment that answers "what now?", set as type: moment/Typografia.tsx), then Etap turnieju, the
// latest results and records, and the sponsors at the end. Every block is a door into its section.

import { ChevronDown, Youtube } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CHAMFER_CLIP as CHAMFER } from '@/components/ui/chamfer';
import { cn } from '@/lib/utils';
import { useTournament } from '@/context/TournamentContext';
import { useSeason } from '../../_shared/context';
import { PlaceLink, useNav, useReducedMotion } from '../../_shared/nav';
import { TeamCrest } from '../../_shared/pieces/basics';
import { HeroMedia } from '../../_shared/pieces/HeroMedia';
import { DiscordIcon, SocialLinks } from '../../_shared/pieces/links';
import { MatchRow } from '../../_shared/pieces/matches';
import type { Place } from '../../_shared/places';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { TOURNAMENTS, type TournamentSlug } from '../../_shared/types';
import { MomentText } from './moment/Typografia';
import { menuRow, Panel, usePopover } from './Popover';
import { Records } from './RecordPlates';
import { StagePart } from './Stage';
import './start.css';

// -- The links row ---------------------------------------------------------------------------------

/** Where the editions' panel opens: below its button, or above it when there is no room below; shifted
 * sideways so that it never leaves the screen. Measured before the paint, in the panel's own (zoomed) pixels. */
function usePlacement(open: boolean, trigger: React.RefObject<HTMLElement | null>, panel: React.RefObject<HTMLElement | null>) {
  const [place, setPlace] = useState<{ up: boolean; shift: number }>({ up: false, shift: 0 });
  useLayoutEffect(() => {
    if (!open) return;
    const measure = () => {
      const b = trigger.current?.getBoundingClientRect();
      const el = panel.current;
      if (!b || !el) return;
      const r = el.getBoundingClientRect();
      const scale = el.offsetWidth ? r.width / el.offsetWidth : 1;
      const margin = 12;
      const below = window.innerHeight - b.bottom - margin;
      const above = b.top - margin;
      const up = r.height + 8 > below && above > below;
      const left = b.left;
      const shift = Math.min(0, window.innerWidth - margin - (left + r.width)) + Math.max(0, margin - left);
      setPlace((p) => (p.up === up && p.shift === shift / scale ? p : { up, shift: shift / scale }));
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, { passive: true });
    return () => { window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure); };
  }, [open, trigger, panel]);
  return place;
}

function Editions() {
  const t = useTranslations('v9');
  const season = useSeason();
  const nav = useNav();
  const pop = usePopover();
  const place = usePlacement(pop.open, pop.trigger, pop.panel);
  const others = season.world.bundle.editions.filter((e) => e.slug !== season.world.slug);
  if (!others.length) return null;
  return (
    <div ref={pop.box} className="relative">
      <button ref={pop.trigger} type="button" aria-expanded={pop.open} onClick={pop.toggle} className="v9-link inline-flex items-center gap-1.5 min-h-[40px]">
        {t('links.editions')}<ChevronDown className={cn('w-3.5 h-3.5 opacity-60 transition-transform duration-200', pop.open !== place.up && 'rotate-180')} aria-hidden />
      </button>
      {pop.open && (
        <Panel ref={pop.panel} aria-label={t('links.editions')} className="w-[min(340px,calc(100vw-24px))] py-1.5 max-h-[min(420px,calc(100dvh-120px))] overflow-y-auto"
          style={place.up ? { top: 'auto', bottom: '100%', marginTop: 0, marginBottom: 8, left: place.shift } : { left: place.shift }}>
          <ul>
            {others.map((e) => {
              const known = (TOURNAMENTS as readonly string[]).includes(e.slug);
              const body = (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {e.logoUrl ? <img src={e.logoUrl} alt="" className="w-8 h-8 object-contain shrink-0" /> : <span className="w-8 h-8 shrink-0 rounded-full" style={{ background: e.primary }} />}
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold">{e.name}</span>
                    <span className="block text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>{[t('links.teams', { n: e.teams }), e.champion ? t('links.champion', { name: e.champion }) : null].filter(Boolean).join(' · ')}</span>
                  </span>
                </>
              );
              return (
                <li key={e.slug}>
                  {known
                    ? <button type="button" className={menuRow} onClick={() => { pop.setOpen(false); nav.choose({ t: e.slug as TournamentSlug }, { kind: 'start' }); }}>{body}</button>
                    : <PlaceLink to={{ kind: 'editions' }} onClick={() => pop.setOpen(false)} className={menuRow}>{body}</PlaceLink>}
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
    </div>
  );
}

/** Discord, Zwiastun, Regulamin, Nagrody, Poprzednie edycje and the socials, on the first screen. */
function LinksRow() {
  const t = useTranslations('v9');
  const season = useSeason();
  const { tournament } = useTournament();
  return (
    <div className="v9-links flex flex-wrap items-center gap-x-6 gap-y-3 mt-5 text-[14px] font-semibold" style={{ color: 'var(--ink-heading)' }}>
      {tournament?.discordUrl && (
        <a href={tournament.discordUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 px-5 h-11 font-logik-extended-bold text-[12px] uppercase tracking-wider text-white hover:brightness-110" style={{ background: '#5865F2', clipPath: CHAMFER }}>
          <DiscordIcon width={18} height={18} />{t('links.discord')}
        </a>
      )}
      {tournament?.trailerUrl && <a href={tournament.trailerUrl} target="_blank" rel="noopener noreferrer" className="v9-link inline-flex items-center gap-2 min-h-[40px]"><Youtube className="w-4 h-4" aria-hidden />{t('links.trailer')}</a>}
      {season.has.rules && <PlaceLink to={{ kind: 'rules' }} className="v9-link inline-flex items-center min-h-[40px]">{t('links.rules')}</PlaceLink>}
      {season.has.prizes && <PlaceLink to={{ kind: 'prizes' }} className="v9-link inline-flex items-center min-h-[40px]">{t('links.prizes')}</PlaceLink>}
      <Editions />
      <SocialLinks size={19} className="gap-0.5 -ml-1.5" />
    </div>
  );
}

// -- Below the first screen ------------------------------------------------------------------------

function Block({ title, to, children, className }: { title: string; to: Place; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('v9-block min-w-0', className)}>
      <PlaceLink to={to} className="v9-kicker font-logik-extended-bold block pb-2 mb-1 hover:underline underline-offset-4" style={{ borderBottom: '1px solid var(--line)' }}>{title}</PlaceLink>
      {children}
    </section>
  );
}

/** What the results block lists (CLASSIC.md round 2, rule 10): on a match day (a match is on or still to
 * come today) that day's matches, live first, then to come, then played; on other days the latest results,
 * any stage, newest first (the page shows four, six from 2560 px). */
export function resultsOf(season: Season): { matchday: boolean; list: SeasonMatch[] } {
  const rank = (m: SeasonMatch) => (m.status === 'live' ? 0 : m.status === 'upcoming' ? 1 : 2);
  const today = season.today.filter((m) => m.status !== 'bye');
  if (today.some((m) => m.status === 'live' || m.status === 'upcoming')) {
    return { matchday: true, list: [...today].sort((a, b) => rank(a) - rank(b) || (rank(a) === 2 ? b.end - a.end : (a.at ?? 0) - (b.at ?? 0))) };
  }
  return { matchday: false, list: season.lastResults(6) };
}

function Results() {
  const t = useTranslations('v9');
  const season = useSeason();
  const { matchday, list } = resultsOf(season);
  if (!list.length) return null;
  return (
    <Block title={matchday ? t('start.today') : t('start.results')} to={{ kind: 'schedule' }}>
      <div className="v9-results">{list.map((m, i) => <MatchRow key={m.id} match={m} showDay={!matchday} className={cn('!min-h-[54px]', !matchday && i >= 4 && 'v9-wide-only')} />)}</div>
    </Block>
  );
}

/** The sponsors as a quiet row at the end: every slide the organizer made, logos and words, in order. */
function SponsorRow() {
  const { tournament } = useTournament();
  const t = useTranslations('v9');
  const s = tournament?.navbarSponsor;
  const slides = s?.enabled ? (s.slides ?? []).filter((x) => x.content?.trim()) : [];
  if (!slides.length) return null;
  const row = slides.map((x) => (x.type === 'image'
    // eslint-disable-next-line @next/next/no-img-element -- the organizer's own file
    ? <img key={x.id} src={x.content} alt="" className="v9-sponsor-logo" loading="lazy" decoding="async" />
    : <span key={x.id} className="v9-sponsor-text">{x.content}</span>));
  return (
    <div className="v9-gutter">
      <div className="v9-sponsors">
        {s?.url ? <a href={s.url} target="_blank" rel="noopener noreferrer sponsored" aria-label={t('start.sponsors')} className="v9-sponsor-row">{row}</a> : <div className="v9-sponsor-row" aria-label={t('start.sponsors')}>{row}</div>}
      </div>
    </div>
  );
}

/** A quiet sign that the page goes on below the first screen. It goes once the visitor scrolls. */
function ScrollCue({ target }: { target: string }) {
  const t = useTranslations('v9');
  const reduced = useReducedMotion();
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (gone) return;
    const check = () => { if (window.scrollY > 24) setGone(true); };
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, [gone]);
  return (
    <button type="button" className="v9-cue" data-gone={gone ? '' : undefined} tabIndex={gone ? -1 : 0} aria-hidden={gone} aria-label={t('start.more')}
      onClick={() => { document.getElementById(target)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); setGone(true); }}>
      <ChevronDown className="w-6 h-6" aria-hidden />
    </button>
  );
}

/** On a phone the frame's top bar shows the logo too: while Start's own media is on screen, the bar leaves it out. */
function useOneLogo(media: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = media.current;
    const root = document.documentElement;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) root.dataset.v9HeroLogo = ''; else delete root.dataset.v9HeroLogo; });
    io.observe(el);
    return () => { io.disconnect(); delete root.dataset.v9HeroLogo; };
  }, [media]);
}

/** Before the draw: the teams already in, the prizes, the rules, as they were. */
function SignUps() {
  const t = useTranslations('v9');
  const season = useSeason();
  const prizes = season.world.bundle.prizes;
  const rules = season.world.bundle.rules;
  return (
    <>
      {season.signedUp.length > 0 && (
        <Block title={t('start.signedUp')} to={{ kind: 'teams' }}>
          <ul className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-3">{season.signedUp.slice(-12).reverse().map((x) => <li key={x.id}><PlaceLink to={x.place} title={x.name} className="grid place-items-center p-1.5 rounded-[4px] hover:bg-[var(--wash)]"><TeamCrest team={x} size={40} /></PlaceLink></li>)}</ul>
        </Block>
      )}
      {season.has.prizes && prizes.length > 0 && <Block title={t('start.prizes')} to={{ kind: 'prizes' }}><ul>{prizes.slice(0, 4).map((p) => <li key={p.id} className="py-2 text-[14px]" style={{ borderBottom: '1px solid var(--line)' }}><span className="block text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>{p.category}</span>{p.description}</li>)}</ul></Block>}
      {rules.length > 0 && <Block title={t('start.rules')} to={{ kind: 'rules' }}><ol>{rules.slice(0, 5).map((s, i) => <li key={s.id} className="flex gap-3 py-2 text-[14px]" style={{ borderBottom: '1px solid var(--line)' }}><span className="tabular-nums w-4 text-right" style={{ color: 'var(--ink-muted)' }}>{i + 1}</span><span className="min-w-0">{s.title}</span></li>)}</ol></Block>}
    </>
  );
}

// -- The page --------------------------------------------------------------------------------------

export function Start() {
  const { tournament } = useTournament();
  const season = useSeason();
  const t = useTranslations('v9');
  const media = useRef<HTMLDivElement>(null);
  useOneLogo(media);
  const description = tournament?.description?.replace(/\s*Zapisy do [\d.]+\s*$/i, '');
  return (
    <div className="v9-start">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{tournament?.name ?? t('words.start')}</h1>
      <section className="v9-hero">
        <div className="v9-hero-block">
          <div ref={media} className="v9-hero-media" aria-hidden><HeroMedia align="center" /></div>
          <div className="v9-hero-text wm2-grid">
            <div className="min-w-0">
              <h2 className="text-xl sm:text-3xl lg:text-[34px] uppercase tracking-[0.06em] font-logik-extended-bold leading-tight" style={{ color: 'var(--ink-heading)' }}>{tournament?.heroTitle || tournament?.name}</h2>
              {description ? <p className="mt-3 max-w-3xl text-[15px] lg:text-base leading-relaxed border-l-2 pl-4" style={{ borderColor: 'var(--accent)', color: 'var(--ink-muted)' }}>{description}</p> : null}
              <LinksRow />
            </div>
            <MomentText />
          </div>
        </div>
        <ScrollCue target="v9-stage" />
      </section>
      <StagePart />
      {season.drawn ? (
        <div className="v9-gutter py-10 flex flex-col gap-12">
          <Results />
          <Records />
        </div>
      ) : (
        <div className="v9-gutter py-10 grid gap-x-12 gap-y-10 grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]"><SignUps /></div>
      )}
      <SponsorRow />
    </div>
  );
}
