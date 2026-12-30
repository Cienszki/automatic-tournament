'use client';

// Start: one composed first screen (the organizer's media, title, description, the links row and the
// moment that answers "what now?", set as type: moment/Typografia.tsx), then Etap turnieju, the
// latest results and records, and the sponsors at the end. Every block is a door into its section.

import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useTournament } from '@/context/TournamentContext';
import { useSeason } from '../../_shared/context';
import { PlaceLink, useReducedMotion } from '../../_shared/nav';
import { TeamCrest } from '../../_shared/pieces/basics';
import { MatchRow } from '../../_shared/pieces/matches';
import { useVariant } from '../../_shared/picker';
import type { Place } from '../../_shared/places';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { Records } from './RecordPlates';
import { StagePart } from './Stage';
import { Hero, HERO_STYLES } from './start/Hero';
import { useKit } from './start/media';
import './start.css';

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
  const style = useVariant('hero', 'Styl Startu', HERO_STYLES, useKit().own);
  return (
    <div className="v9-start">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{tournament?.name ?? t('words.start')}</h1>
      <Hero n={style} prizes media={media} cue={<ScrollCue target="v9-stage" />} />
      <StagePart />
      {season.drawn ? (
        <div className="v9-gutter py-10 flex flex-col gap-12">
          <Results />
          <Records />
        </div>
      ) : (
        <div className="v9-gutter py-10 grid gap-x-12 gap-y-10 grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]"><SignUps /></div>
      )}
    </div>
  );
}
