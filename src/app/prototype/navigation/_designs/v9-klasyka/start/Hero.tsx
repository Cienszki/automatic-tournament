'use client';

// Start's first screen in ten styles (WP-91, the picker's "Styl Startu", `&x-hero=N`). Every style is the same
// three parts on the page's one column: what stands in the middle (the logo; after the final the champion), the
// words, and the moment. The styles differ in the media behind and around them, and where the parts stand.
// Media is never clickable, a logo is always whole, and text over media stands on a veil in the page's colour.

import { useTranslations } from 'next-intl';
import React, { useEffect, useState } from 'react';
import { teamColor } from '../../../_shared/fixtures/crests';
import { PlaceLink, useReducedMotion } from '../../../_shared/nav';
import { TeamCrest, useBox } from '../../../_shared/pieces/basics';
import { CrestFill } from '../../../_shared/pieces/crestTile';
import type { Team } from '../../../_shared/season/world';
import { useMoment, type Moment } from '../moment/model';
import { MomentText } from '../moment/Typografia';
import { BigText } from './BigText';
import { Clip, Logo, SidePicture, Still, useKit } from './media';
import { Socials, Words } from './Words';
import './hero.css';

export const HERO_STYLES = ['Logo', 'Logo i obraz lub klip', 'Logo między obrazami', 'Pas wideo', 'Wideo na cały ekran', 'Obraz na cały ekran', 'Cięcie', 'Okładka', 'Tryptyk', 'Pokaz obrazów'] as const;

// -- After the final: the champion --------------------------------------------------------------------

type Champ = Extract<Moment, { kind: 'champion' }>;

function FinalLine({ m }: { m: Champ }) {
  const t = useTranslations('v9');
  if (!m.final || !m.opponent) return null;
  return <PlaceLink to={m.final.place} className="st-final">{t('start.final', { score: m.score ?? '' })}<span className="wm2-loser"><TeamCrest team={m.opponent} size={24} />{m.opponent.name}</span></PlaceLink>;
}

/** The champion as the biggest thing of the page: the crest, the name as large as it fits, the final. */
function Champion({ m, align = 'left', crest = true }: { m: Champ; align?: 'left' | 'center'; crest?: boolean }) {
  const t = useTranslations('v9');
  const [ref, box] = useBox<HTMLDivElement>();
  return (
    <div className="st-champ" data-align={align} style={{ ['--team' as string]: teamColor(m.team) }}>
      {crest && <PlaceLink to={m.team.place} className="st-champ-crest" aria-label={m.team.name}><span aria-hidden className="wm2-glow" /><TeamCrest team={m.team} size={260} /></PlaceLink>}
      <div ref={ref} className="st-champ-text">
        <p className="st-champ-kicker font-logik-extended-bold">{t('start.champion')}</p>
        <PlaceLink to={m.team.place} className="st-champ-name"><BigText text={m.team.name} max={132} lines={2} align={align} hug={Math.max(40, box.h - 86)} style={{ color: 'var(--ink-title)' }} /></PlaceLink>
        <FinalLine m={m} />
      </div>
    </div>
  );
}

// -- 10. Pokaz obrazów --------------------------------------------------------------------------------

/** Full-screen pictures that dissolve into one another; the short lines above the words choose one. */
function useShow(n: number, on: boolean) {
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!on || reduced || n < 2) return;
    const id = window.setTimeout(() => setAt((i) => (i + 1) % n), 7000);
    return () => window.clearTimeout(id);
  }, [at, n, on, reduced]);
  return [at, setAt] as const;
}

// -- The styles --------------------------------------------------------------------------------------

export function Hero({ n, social, glow, prizes, media, cue }: { n: number; social: number; glow: boolean; prizes: boolean; media: React.RefObject<HTMLDivElement>; cue: React.ReactNode }) {
  const m = useMoment();
  const kit = useKit();
  const champ = m?.kind === 'champion' ? m : null;
  const [at, setAt] = useShow(kit.gallery.length, n === 10);
  const middle = n === 1 || n === 3 || n === 4 || n === 9;
  const centre = champ ? <Champion m={champ} align={middle ? 'center' : 'left'} crest={n !== 7} /> : <Logo at={middle || n === 2 ? 'xMidYMid' : 'xMinYMid'} />;
  // After the final the tournament's logo stands small where the moment was: still its page.
  const side = champ ? <div className="st-small-logo" aria-hidden><Logo at="xMaxYMax" /></div> : <MomentText />;
  return (
    <section className="st-hero" data-hero={n} data-champ={champ ? '' : undefined} style={champ ? { ['--team' as string]: teamColor(champ.team as Team) } : undefined}>
      {n === 1 && glow && <div aria-hidden className="st-lights st-bleed"><i /><i /><b /></div>}
      {n === 5 && <div className="st-full st-bleed"><Clip /><span className="st-veil" /></div>}
      {n === 6 && <div className="st-full st-bleed"><Still /><span className="st-veil" /></div>}
      {n === 7 && <div className="st-cut st-bleed" aria-hidden><span className="st-cut-line" /><div className="st-cut-pic">{champ ? <span className="st-cut-team"><CrestFill team={champ.team} w={900} h={900} big /></span> : <Still />}</div></div>}
      {n === 8 && <div className="st-cover st-bleed"><div className="st-cover-pic"><Still /><span className="st-veil" /></div><span className="st-cover-line" /></div>}
      {n === 9 && <div className="st-trio st-bleed" aria-hidden>{kit.gallery.slice(0, 3).map((x, i) => <div key={i}><div><Still still={x} /></div></div>)}<span className="st-veil" /></div>}
      {n === 10 && <div className="st-full st-show st-bleed">{kit.gallery.map((x, i) => <Still key={i} still={x} on={i === at} />)}<span className="st-veil" /></div>}
      <div className="st-in">
        <div ref={media} className="st-media">
          {n === 3 && <><SidePicture side={kit.left} at="left" /><SidePicture side={kit.right} at="right" /></>}
          {n === 4 && <div className="st-band st-bleed"><Clip /><span className="st-veil" /></div>}
          <div className="st-main">{centre}</div>
          {n === 2 && <div className="st-half-clip"><Clip soft /></div>}
        </div>
        <div className="st-foot">
          <Words prizes={prizes} social={social} />
          {side}
        </div>
      </div>
      {n === 10 && kit.gallery.length > 1 && <div className="st-dots">{kit.gallery.map((_, i) => <button key={i} type="button" aria-label={`${i + 1} / ${kit.gallery.length}`} aria-current={i === at ? 'true' : undefined} onClick={() => setAt(i)} />)}</div>}
      {(social === 2 || social === 3 || social === 5) && <Socials className={`st-socials-at st-socials-${social}`} />}
      {cue}
    </section>
  );
}
