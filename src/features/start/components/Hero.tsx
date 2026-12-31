'use client';

// Start's first screen in the organizer's style (one of ten, NAVIGATION.md section 15). Every style is the
// same three parts on the page's one column: what stands in the middle (the logo; after the final the
// champion), the words, and the moment. The styles differ in the media behind and around them, and where the
// parts stand (hero.css). Media is never clickable, and text over media stands on a veil in the page's colour.

import { useTranslations } from 'next-intl';
import { useEffect, useState, type ReactNode } from 'react';
import type { HeroStyle } from '@/platform/db/schema/json';
import type { Champion as ChampionState } from '../domain/moment';
import type { StartTeam } from '../domain/teams';
import { Clip, Logo, SidePicture, Still } from './media';
import { Moment } from './Moment';
import { Crest, PlaceLink, vars } from './parts';
import { useStart } from './start-context';
import { Socials, Words } from './Words';
import './hero.css';

/** The champion as the biggest thing of the page: the crest, the name as large as it fits, the final. */
function Champion({ team, final, middle, crest }: { team: StartTeam; final: ChampionState['final']; middle: boolean; crest: boolean }) {
  const t = useTranslations('start');
  const { teamOf } = useStart();
  const loser = teamOf(final?.loser);
  const place = { kind: 'team', id: team.slug } as const;
  return (
    <div className="first-champ" data-align={middle ? 'center' : 'left'}>
      {crest && <PlaceLink to={place} className="first-champ-crest" aria-label={team.name}><span aria-hidden className="moment-glow" /><Crest team={team} size={260} /></PlaceLink>}
      <div className="first-champ-text">
        <p className="first-champ-kicker font-logik-extended-bold">{t('champion')}</p>
        <PlaceLink to={place} className="first-champ-name font-logik-extended-bold" style={vars({ '--w1': team.fit.line, '--w2': team.fit.title })}><span>{team.name}</span></PlaceLink>
        {final && loser && <PlaceLink to={{ kind: 'match', id: final.id }} className="first-final">{t('final', { score: final.score })}<span className="moment-loser"><Crest team={loser} size={24} />{loser.name}</span></PlaceLink>}
      </div>
    </div>
  );
}

/** Full-screen pictures that dissolve into one another, seven seconds each. */
function useShow(n: number, on: boolean) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!on || n < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setTimeout(() => setAt((i) => (i + 1) % n), 7000);
    return () => window.clearTimeout(id);
  }, [at, n, on]);
  return [at, setAt] as const;
}

/** The styles whose logo stands in the middle of the page. */
const MIDDLE: readonly HeroStyle[] = ['logo', 'sides', 'band', 'triptych'];

/** What lies behind the first screen, to the real edges of the window. */
function Behind({ champion, at }: { champion: StartTeam | null; at: number }) {
  const { hero } = useStart().page;
  switch (hero.style) {
    case 'logo': return hero.glow ? <div aria-hidden className="first-lights first-bleed"><i /><i /><b /></div> : null;
    case 'full-clip': return <div className="first-full first-bleed"><Clip hero={hero} /><span className="first-veil" /></div>;
    case 'full-picture': return <div className="first-full first-bleed"><Still hero={hero} still={hero.still} /><span className="first-veil" /></div>;
    case 'cut': return (
      <div className="first-cut first-bleed" aria-hidden>
        <span className="first-cut-line" />
        <div className="first-cut-pic">{champion ? <span className="first-cut-team"><Crest team={champion} size={900} /></span> : <Still hero={hero} still={hero.still} />}</div>
      </div>
    );
    case 'cover': return <div className="first-cover first-bleed"><div className="first-cover-pic"><Still hero={hero} still={hero.still} /><span className="first-veil" /></div><span className="first-cover-line" /></div>;
    case 'triptych': return <div className="first-trio first-bleed" aria-hidden>{hero.gallery.map((x, i) => <div key={i}><div><Still hero={hero} still={x} /></div></div>)}<span className="first-veil" /></div>;
    case 'show': return <div className="first-full first-show first-bleed">{hero.gallery.map((x, i) => <Still key={i} hero={hero} still={x} on={i === at} />)}<span className="first-veil" /></div>;
    default: return null;
  }
}

export function Hero({ cue }: { cue: ReactNode }) {
  const t = useTranslations('start');
  const { page: { hero }, moment, teamOf } = useStart();
  const { style, gallery } = hero;
  const show = style === 'show';
  const [at, setAt] = useShow(gallery.length, show);
  const won = moment?.kind === 'champion' ? moment : null;
  const champion = teamOf(won?.team);
  const middle = MIDDLE.includes(style);
  return (
    <section className="first-hero" data-hero={style} data-champ={champion ? '' : undefined} style={champion ? vars({ '--team': champion.color }) : undefined}>
      <Behind champion={champion} at={at} />
      <div className="first-in">
        <div className="first-media">
          {style === 'sides' && <><SidePicture side={hero.left} at="left" /><SidePicture side={hero.right} at="right" /></>}
          {style === 'band' && <div className="first-band first-bleed"><Clip hero={hero} /><span className="first-veil" /></div>}
          <div className="first-main">{champion && won ? <Champion team={champion} final={won.final} middle={middle} crest={style !== 'cut'} /> : <Logo hero={hero} at={middle || style === 'clip' ? 'center' : 'left'} />}</div>
          {style === 'clip' && <div className="first-half-clip"><Clip hero={hero} soft /></div>}
        </div>
        <div className="first-foot">
          <Words />
          {/* After the final the tournament's logo stands small where the moment was: still its page. */}
          {champion ? <div className="first-small-logo" aria-hidden><Logo hero={hero} at="right-bottom" small /></div> : <Moment />}
        </div>
      </div>
      {show && <div className="first-dots">{gallery.map((_, i) => <button key={i} type="button" aria-label={t('picture', { n: i + 1, all: gallery.length })} aria-current={i === at ? 'true' : undefined} onClick={() => setAt(i)} />)}</div>}
      {hero.socials === 'corner' && <Socials className="first-socials-at" />}
      {cue}
    </section>
  );
}
