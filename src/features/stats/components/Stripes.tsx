'use client';

// Drużyna kolejki's five slanted stripes, the family of Drużyny's band. Pointing at one opens it: the
// stripes lie one over another like cards, so opening only slides them (no width ever changes). All their
// geometry is the style sheet's, from the size of the band. On a phone the five stand one under another.

import { useState } from 'react';
import { HeroFigure } from '@/ui/hero-figure';
import type { SeriesPick } from '../domain/views/team-of-the-week';
import { Slim, Wide, WIDE_WINDOW } from './kit/form';
import { roleKey } from './kit/Fan';
import { Crest, Face, Fit, To, usePlaces } from './kit/parts';
import { useNumbers, useStatistic, useStats, useWords, vars } from './stats-context';
import './stripes.css';

export interface StripePick { role: string; best: SeriesPick }

/** `form`: for a page that stands in one form already, so that the other one's pictures are not asked for. */
export function Stripes({ picks, form }: { picks: StripePick[]; form?: 'wide' | 'slim' }) {
  const top = picks.reduce((a, p, i) => (p.best.points > picks[a].best.points ? i : a), 0);
  const [on, setOn] = useState(top);
  return (
    <>
      {form !== 'slim' && <Wide>
        <div className="fives">
          <div className="fives-row" style={vars({ '--n': picks.length })}>
            {picks.map((p, k) => <Stripe key={p.role} pick={p} k={k} on={on} enter={() => setOn(k)} />)}
          </div>
        </div>
      </Wide>}
      {form !== 'wide' && <Slim><div className="fives-slim">{picks.map((p, i) => <SlimStripe key={p.role} pick={p} top={i === top} />)}</div></Slim>}
    </>
  );
}

const WHITE = '!text-white';

function Stripe({ pick: { role, best }, k, on, enter }: { pick: StripePick; k: number; on: number; enter: () => void }) {
  const s = useStatistic();
  const t = useWords();
  const at = usePlaces();
  const { whole, one } = useNumbers();
  const { person, clubOf, club } = useStats();
  const [p, team, rival] = [person(best.player), clubOf(best.player), club(best.rival)];
  const open = k === on;
  const name = p?.name ?? '';
  const numbers = [['kda', one(best.kda)], ['kills', one(best.kills)], ['gpm', whole(best.gpm)]] as const;
  return (
    <To to={at.player(best.player)} onMouseEnter={enter} onFocus={enter} aria-label={name} className="five" data-on={open ? '' : undefined}
      style={{ zIndex: k, ...vars({ '--k': k, '--past': k > on ? 1 : 0, '--c': team?.color ?? 'var(--accent)' }) }}>
      <span className="five-in">
        {/* The hero, close up in a closed stripe; an open one gives it the right half. */}
        {best.hero > 0 && <span className="five-hero"><HeroFigure heroId={best.hero} width={1080} face={[0.5, 0.27]} zoom={1.02} lead={open} only={WIDE_WINDOW} /></span>}
        <span className="five-veil" />
        <span className="five-role"><Fit text={s(`role.${roleKey(role)}`)} max={15} min={8} className={WHITE} /></span>
        <span className="five-fold five-shut" data-off={open ? '' : undefined}>
          <Face person={p} size="var(--photo)" ring="rgba(255,255,255,.6)" large className="ml-[14%]" />
          <span className="five-points"><Fit text={one(best.points)} max="1em" className={`${WHITE} !leading-none`} /></span>
          <span className="block mt-1"><Fit text={name} max={25} min={8} className={`stat-name ${WHITE}`} /></span>
        </span>
        {/* Every line starts at the stripe's own slanted edge. */}
        <span className="five-fold five-open" data-off={open ? undefined : ''}>
          <span className="five-face"><Face person={p} size="var(--photo)" ring="#fff" large /></span>
          <span className="five-name"><Fit text={name} max="1em" className={`stat-name ${WHITE}`} /></span>
          {team && <span className="five-team"><Crest club={team} size="var(--crest)" /><span>{team.name}{rival && <span className="five-rival">{t('against', { result: best.result ?? '', team: rival.name })}</span>}</span></span>}
          <span className="five-total"><b className="font-logik-extended-bold">{one(best.points)}</b><span>{t('perGameShort')}</span></span>
          <span className="five-numbers">{numbers.map(([key, value]) => <span key={key}><b className="font-logik-extended-bold">{value}</b><span>{key === 'kda' ? s('name.kda') : s(`name.${key}`).toLowerCase()}</span></span>)}</span>
        </span>
      </span>
    </To>
  );
}

function SlimStripe({ pick: { role, best }, top }: { pick: StripePick; top: boolean }) {
  const s = useStatistic();
  const at = usePlaces();
  const { one } = useNumbers();
  const { person, clubOf } = useStats();
  const p = person(best.player);
  return (
    <To to={at.player(best.player)} className="five-slim" data-top={top ? '' : undefined} style={vars({ '--c': clubOf(best.player)?.color ?? 'var(--accent)' })}>
      <span className="five-slim-hero"><HeroFigure heroId={best.hero} width={1080} face={[0.55, 0.36]} zoom={top ? 1.7 : 1.9} lazy /></span>
      <span className="five-slim-veil" />
      <span className="five-slim-who">
        <Face person={p} size={top ? 104 : 80} ring="rgba(255,255,255,.7)" />
        <span className="w-[46%]"><span className="block text-[13px] text-white/80">{s(`role.${roleKey(role)}`)}</span><Fit text={p?.name ?? ''} max={top ? 28 : 21} className={WHITE} /><Fit text={one(best.points)} max={top ? 54 : 36} className={`${WHITE} !leading-none`} /></span>
      </span>
    </To>
  );
}
