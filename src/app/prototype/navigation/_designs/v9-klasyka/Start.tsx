'use client';

// Start: one composed first screen in ten styles (start/Hero.tsx), then a band for every place of the
// navigation (start/Bands.tsx, Stage.tsx), each a door into its section. A member's own team and a caster's
// work come first; the prizes stand here when the tournament has only one or two.

import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useRef, useState } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { usePersona, useSeason } from '../../_shared/context';
import { PlaceLink, useReducedMotion } from '../../_shared/nav';
import { MatchRow } from '../../_shared/pieces/matches';
import { useVariant } from '../../_shared/picker';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { StagePart } from './Stage';
import { nowOf } from './stages';
import { ONE_PRIZE, TWO_PRIZES } from '../../_shared/fixtures/startGames';
import { useMoment } from './moment/model';
import { Area, HOVERS } from './start/Area';
import { CasterBand, GamesBand, PickemTeaser, PrizesBand, RecordCard, TeamCard } from './start/Bands';
import { Hero, HERO_STYLES } from './start/Hero';
import { useKit } from './start/media';
import { MINE, MyTeamBand } from './start/Mine';
import { SocialFoot } from './start/Words';
import './start.css';

// -- Below the first screen ------------------------------------------------------------------------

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
  const { matchday, list: all } = resultsOf(season);
  // Etap turnieju shows the pairs of the round being played: they are not listed twice.
  const now = nowOf(season);
  const shown = new Set(now?.kind === 'playoffs' ? now.pairs.map((m) => m.id) : []);
  const list = all.filter((m) => !shown.has(m.id));
  if (!list.length) return null;
  return (
    <Area to={{ kind: 'schedule' }} label={matchday ? t('start.today') : t('start.results')}>
      <div>{list.slice(0, 5).map((m) => <MatchRow key={m.id} match={m} showDay={!matchday} className="sb-match" />)}</div>
    </Area>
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

// -- The page --------------------------------------------------------------------------------------

export function Start() {
  const { tournament } = useTournament();
  const season = useSeason();
  const persona = usePersona();
  const t = useTranslations('v9');
  const media = useRef<HTMLDivElement>(null);
  useOneLogo(media);
  const style = useVariant('hero', 'Styl Startu', HERO_STYLES, useKit().own);
  const glow = useVariant('glow', 'Poświata pod logo', ['Wyłączona', 'Włączona']) === 2;
  const pool = [null, ONE_PRIZE, TWO_PRIZES][useVariant('start-prizes', 'Nagrody na Starcie', ['Jak w turnieju', 'Jedna', 'Dwie']) - 1];
  const mine = useVariant('mine', 'Moja drużyna na Starcie', MINE);
  const hover = useVariant('hover', 'Najechanie na część', HOVERS);
  const moment = useMoment();
  const prizes = pool && <PrizesBand pool={pool} />;
  const over = season.phase === 'over';
  return (
    <div className="v9-start" data-hover={hover}>
      <h1 data-screen-title tabIndex={-1} className="sr-only">{tournament?.name ?? t('words.start')}</h1>
      <Hero n={style} glow={glow} prizes={!pool} media={media} cue={<ScrollCue target="v9-below" />} />
      <div id="v9-below">
        {!over && (persona.team || persona.isCaster) && <div className="v9-gutter sb-first"><MyTeamBand n={mine} moment={moment} />{season.drawn && <CasterBand />}</div>}
        <StagePart results={<Results />} />
        <div className="v9-gutter sb">
          {prizes}
          <div className="sb-two"><TeamCard />{season.drawn ? <RecordCard /> : season.has.pickem && <PickemTeaser />}</div>
          {season.drawn && <GamesBand />}
          <SocialFoot />
        </div>
      </div>
    </div>
  );
}
