'use client';

// Start (NAVIGATION.md section 15): one composed first screen in the organizer's style, then a short way
// into every place of the site. A member's own team and a caster's work come first; the prizes stand here
// when the tournament has only one or two.

import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useFrame } from '@/features/site/frame';
import type { StartPage } from '../domain/page';
import { CasterBand, GamesBand, PickemTeaser, PrizesBand, RecordCard, TeamCard } from './Bands';
import { Hero } from './Hero';
import { MemberBand } from './Member';
import { StagePart } from './Stage';
import { StartProvider, useStart } from './start-context';
import './start.css';

const BELOW = 'start-below';

/** A quiet sign that the page goes on below the first screen. It goes once the visitor scrolls. */
function ScrollCue() {
  const t = useTranslations('start');
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (gone) return;
    const check = () => { if (window.scrollY > 24) setGone(true); };
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, [gone]);
  const down = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(BELOW)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    setGone(true);
  };
  return <button type="button" className="start-cue" data-gone={gone ? '' : undefined} tabIndex={gone ? -1 : 0} aria-hidden={gone} aria-label={t('more')} onClick={down}><ChevronDown aria-hidden /></button>;
}

function Below() {
  const { page, mine } = useStart();
  const { visitor } = useFrame();
  const drawn = page.phase !== 'registration' && page.phase !== 'draw';
  const caster = visitor.places.caster && drawn;
  return (
    <div id={BELOW}>
      {page.phase !== 'over' && (mine || caster) && <div className="start-gutter band-first">{mine && <MemberBand team={mine} />}{caster && <CasterBand />}</div>}
      <StagePart />
      <div className="start-gutter bands">
        {page.prizes.length > 0 && <PrizesBand prizes={page.prizes} />}
        <div className="band-two">{page.cards.length > 0 && <TeamCard />}{drawn ? page.record && <RecordCard record={page.record} /> : page.pickem && <PickemTeaser pickem={page.pickem} />}</div>
        {drawn && <GamesBand />}
      </div>
    </div>
  );
}

export function StartScreen({ page, name }: { page: StartPage; name: string }) {
  return (
    <StartProvider page={page}>
      <div className="start">
        <h1 className="sr-only">{name}</h1>
        <Hero cue={<ScrollCue />} />
        <Below />
      </div>
    </StartProvider>
  );
}
