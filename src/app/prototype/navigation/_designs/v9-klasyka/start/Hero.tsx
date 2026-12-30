'use client';

// Start's first screen in nine styles (WP-91, the picker's "Styl Startu", `&x-hero=N`). Every style is the same
// three parts on the page's one column: what stands in the middle (the logo; after the final the champion), the
// words, and the moment. The styles differ in the media behind and around them, and where the parts stand.
// Media is never clickable, a logo is always whole, and text over media stands on a veil in the page's colour.

import { useTranslations } from 'next-intl';
import React from 'react';
import { useTournament } from '@/context/TournamentContext';
import { useNow, useSeason } from '../../../_shared/context';
import { teamColor } from '../../../_shared/fixtures/crests';
import { placesOf } from '../../../_shared/fixtures/registration';
import { PlaceLink } from '../../../_shared/nav';
import { TeamCrest, useBox } from '../../../_shared/pieces/basics';
import { CrestFill } from '../../../_shared/pieces/crestTile';
import { Countdown } from '../../../_shared/pieces/matches';
import { words } from '../../../_shared/season/time';
import type { Team } from '../../../_shared/season/world';
import { stepsOf } from '../stages';
import { useMoment, type Moment, type Side } from '../moment/model';
import { killsOf, useGameLine, W } from '../moment/parts';
import { AlsoLive, MomentLinks, MomentText } from '../moment/Typografia';
import { BigText } from './BigText';
import { Clip, Logo, SidePicture, Still, useKit } from './media';
import { Stripes } from './Stripes';
import { Words } from './Words';
import './hero.css';

export const HERO_STYLES = ['Logo', 'Logo i obraz lub klip', 'Logo między obrazami', 'Pas wideo', 'Wideo na cały ekran', 'Obraz na cały ekran', 'Cięcie', 'Plakat', 'Mecz'] as const;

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

// -- 8. Plakat ---------------------------------------------------------------------------------------

/** The poster's lines: when, how, how many. */
function PosterFacts() {
  const season = useSeason();
  const t = useTranslations('v9');
  const steps = stepsOf(season);
  const play = steps.filter((s) => s.kind !== 'registration' && s.kind !== 'draw');
  const from = words(play[0]?.start ?? season.span.start, season.zone);
  const to = words(play.at(-1)?.end ?? season.span.end, season.zone);
  const { stages, groups } = season.world;
  const format = [...stages].sort((a, b) => a.position - b.position).map((s) => (s.kind === 'swiss' ? 'Swiss' : s.kind === 'bracket' ? (season.has.lan ? 'finał na LAN-ie' : 'playoffy') : groups.length > 1 ? (season.has.divisions ? `${groups.length} dywizje` : t('calendar.groupsIn', { n: groups.length })) : 'każdy z każdym'));
  const n = placesOf(season.world);
  const count = season.registrationOpen ? t('hero.places', { in: season.signedUp.length, all: n }) : t('links.teams', { n: season.teams.length });
  return (
    <div className="st-facts font-logik-extended-bold">
      <span>{from.dateLong} – {to.dateLong}</span><span>{format.join(', ')}</span><span>{count}</span>
    </div>
  );
}

// -- 9. Mecz -----------------------------------------------------------------------------------------

const SLOPE = Math.tan((16 * Math.PI) / 180);

function Half({ side, at, h, tile }: { side: Side; at: 'a' | 'b'; h: number; tile: number }) {
  const c = side.team ? teamColor(side.team) : '#3a3d45';
  const name = <BigText text={side.name} max={84} lines={side.name.length > 13 ? 2 : 1} align={at === 'a' ? 'right' : 'left'} valign="middle" style={{ color: '#fff' }} />;
  return (
    <div className="st-half" data-at={at} style={{ ['--c' as string]: c }}>
      <span aria-hidden className="st-half-bg" />
      <span className="st-half-tile" style={{ width: tile, height: h }}>{side.team && <CrestFill team={side.team} w={tile} h={h} big />}</span>
      {side.team ? <PlaceLink to={side.team.place} className="st-half-name">{name}</PlaceLink> : <span className="st-half-name">{name}</span>}
    </div>
  );
}

function Centre({ m }: { m: Extract<Moment, { kind: 'live' | 'next' }> }) {
  const t = useTranslations('v9');
  const game = useGameLine(m.kind === 'live' ? m.game : null);
  const k = m.kind === 'live' ? killsOf(m) : null;
  return (
    <div className="st-centre-in">
      <p className="st-centre-kicker">{m.kind === 'live' && <span className="wm2-dot nav-live-dot" aria-hidden />}{m.kind === 'live' ? t('start.live') : t('start.next')}</p>
      {m.kind === 'live' ? <p className="st-centre-big font-logik-extended-bold">{m.scoreA}<span>:</span>{m.scoreB}</p>
        : m.at ? <p className="st-centre-big font-logik-extended-bold">{m.at.time}</p> : <p className="st-centre-big st-centre-mid font-logik-extended-bold">{m.context}</p>}
      {m.kind === 'live' ? <p>{[game, k ? `${W.kills} ${k.a}:${k.b}` : null].filter(Boolean).join(' · ') || m.context}</p>
        : <p>{m.at ? <>{m.at.weekdayLong}, {m.at.dateLong}</> : t('hero.noTime')}</p>}
      {(m.kind === 'live' ? !!game : !!m.at) && m.context && <p className="st-centre-quiet">{m.context}</p>}
      <div className="st-centre-links"><MomentLinks m={m} /></div>
    </div>
  );
}

function MatchStage({ m }: { m: Moment }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const [ref, box] = useBox<HTMLDivElement>();
  const small = box.w > 0 && box.w < 700;
  const h = small && (m.kind === 'live' || m.kind === 'next') ? 236 : box.h || 360;
  const tile = Math.round(box.w * (small ? 0.36 : 0.225));
  const crest = Math.round(h * 0.66);
  if (m.kind === 'live' || m.kind === 'next') {
    const a = season.team(m.match.a);
    return (
      <div ref={ref} className="st-stage" data-small={small ? '' : undefined} role="group" aria-label={`${m.a.name} – ${m.b.name}`} style={{ ['--h' as string]: `${h}px`, ['--tile' as string]: `${tile}px`, ['--c' as string]: a ? teamColor(a) : '#333' }}>
        <Half side={m.a} at="a" h={crest} tile={tile} />
        <div className="st-centre"><Centre m={m} /></div>
        <Half side={m.b} at="b" h={crest} tile={tile} />
      </div>
    );
  }
  if (m.kind === 'champion') {
    const c = teamColor(m.team);
    const ct = small ? { w: 190, h: 200 } : { w: tile * 1.25, h };
    return (
      <div ref={ref} className="st-stage st-stage-champ" style={{ ['--h' as string]: `${h}px`, ['--tile' as string]: `${tile}px`, ['--c' as string]: c, ['--team' as string]: c }}>
        <span aria-hidden className="st-half-bg" />
        <PlaceLink to={m.team.place} className="st-half-tile" style={{ width: ct.w, height: ct.h }} aria-label={m.team.name}><CrestFill team={m.team} w={ct.w} h={ct.h} big /></PlaceLink>
        <div className="st-stage-champ-text">
          <p className="st-champ-kicker font-logik-extended-bold">{t('start.champion')}</p>
          <PlaceLink to={m.team.place} className="st-champ-name"><BigText text={m.team.name} max={170} lines={2} hug={small ? 90 : Math.max(60, h * 0.76 - 86)} style={{ color: '#fff' }} /></PlaceLink>
          <FinalLine m={m} />
        </div>
      </div>
    );
  }
  const reg = m.kind === 'registration';
  const at = reg ? m.closesAt : m.drawAt;
  return (
    <div ref={ref} className="st-stage st-stage-reg" style={{ ['--h' as string]: `${h}px` }}>
      <Stripes teams={m.teams} places={placesOf(season.world)} height={small ? 220 : h} names split={small ? 0 : 400} />
      <div className="st-centre"><div className="st-centre-in">
        <p className="st-centre-kicker">{reg ? t('start.registration') : t('start.draw')}</p>
        <p className="st-centre-big st-centre-count font-logik-extended-bold"><Countdown to={reg ? m.closes : m.at} /></p>
        <p>{reg ? t('start.closes', { date: at.dateLong, time: at.time }) : t('start.drawAt', { date: at.dateLong, time: at.time })}</p>
        <p className="st-centre-quiet">{t('hero.places', { in: m.teams.length, all: placesOf(season.world) })}</p>
        <div className="st-centre-links"><MomentLinks m={m} /></div>
      </div></div>
    </div>
  );
}

/** What stands beside the words when the match itself is the picture: the other matches on. */
function MatchSide({ m }: { m: Moment }) {
  useNow(30_000);
  if (m.kind === 'live') return m.others.length ? <div className="st-matchside"><AlsoLive list={m.others} /></div> : null;
  return null;
}

// -- The nine ----------------------------------------------------------------------------------------

export function Hero({ n, prizes, media, cue }: { n: number; prizes: boolean; media: React.RefObject<HTMLDivElement>; cue: React.ReactNode }) {
  const m = useMoment();
  const kit = useKit();
  const { tournament } = useTournament();
  const champ = m?.kind === 'champion' ? m : null;
  const middle = n === 1 || n === 3 || n === 4;
  const centre = champ && n !== 9 ? <Champion m={champ} align={middle ? 'center' : 'left'} crest={n !== 7} />
    : n === 8 ? <BigText text={tournament?.name ?? ''} justify hugPhone={280} lines={3} max={900} gap={0.14} style={{ color: 'var(--ink-title)' }} />
      : n === 9 ? (m ? <MatchStage m={m} /> : <Logo />)
        : <Logo at={middle || n === 2 ? 'xMidYMid' : 'xMinYMid'} />;
  // After the final the tournament's logo stands small where the moment was: still its page.
  const others = n === 9 && m?.kind === 'live' && m.others.length > 0;
  const side = champ ? <div className="st-small-logo" aria-hidden><Logo at="xMaxYMid" /></div> : n === 9 && m ? (others && <MatchSide m={m} />) : <MomentText />;
  return (
    <section className="st-hero" data-hero={n} data-champ={champ ? '' : undefined} style={champ ? { ['--team' as string]: teamColor(champ.team as Team) } : undefined}>
      {n === 1 && <div aria-hidden className="st-lights st-bleed"><i /><i /><b /></div>}
      {n === 5 && <div className="st-full st-bleed"><Clip /><span className="st-veil" /></div>}
      {n === 6 && <div className="st-full st-bleed"><Still drift /><span className="st-veil" /></div>}
      {n === 7 && <div className="st-cut st-bleed"><span className="st-cut-line" /><div className="st-cut-pic"><div>{champ ? <span className="st-cut-team"><CrestFill team={champ.team} w={900} h={900} big /></span> : <Still />}</div></div></div>}
      <div className="st-in">
        <div ref={media} className="st-media">
          {n === 3 && <><SidePicture side={kit.left} at="left" /><SidePicture side={kit.right} at="right" /></>}
          {n === 4 && <div className="st-band st-bleed"><Clip /><span className="st-veil" /></div>}
          <div className="st-main">{centre}</div>
          {n === 2 && <div className="st-half-clip"><Clip /></div>}
        </div>
        {n === 8 && <PosterFacts />}
        <div className="st-foot">
          <Words prizes={prizes} />
          {side}
        </div>
      </div>
      {cue}
    </section>
  );
}
