'use client';

// Drużyny's team selector, "Pasy": the band is the selector, one slanted stripe per team in its colour.
// A team's crest fills the foot of its stripe, cut by the slant; the chosen stripe widens into the
// team's header and its crest grows from the foot to the band's full height ("Herb"). A stripe shows
// its team's name where it fits and its tag where it does not. Where the stripes would be too thin (a
// phone, a small window with many teams) they are a row to swipe, with the header under it.

import { useTranslations } from 'next-intl';
import { LayoutGrid } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { PhoneSheet } from '@/features/site/frame';
import type { BandTeam } from '../domain/band';
import { shiftOf, stripeSizes, stripesFrom } from '../domain/stripes';
import { CrestFill } from './CrestFill';
import { Crest, PlaceLink } from './parts';
import { Backdrop, TeamHead } from './TeamHead';
import { useTeams, vars } from './teams-context';

const SLIDE: KeyframeAnimationOptions = { duration: 380, easing: 'cubic-bezier(.2, .8, .2, 1)' };
const LEAN = 'skewX(-16deg)';

const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;

/**
 * "Herb": the stripes slide from where they were, the chosen and the last chosen stripe's colour
 * stretches or shrinks to its new width, and the crest grows out of its stripe's foot while the last one
 * goes back into its own. The page is already in its final state; only transform and opacity play.
 */
function slide(row: HTMLElement, from: number, to: number) {
  const stripes = [...row.children] as HTMLElement[];
  const [wide, narrow] = [stripes[to]?.offsetWidth, stripes[from]?.offsetWidth];
  if (!wide || !narrow || !stripes[0].animate) return;
  stripes.forEach((el, k) => {
    const dx = shiftOf({ wide, narrow }, k, from, to);
    if (dx) el.animate([{ transform: `translateX(${dx}px) ${LEAN}` }, { transform: LEAN }], SLIDE);
  });
  const part = (k: number, name: string) => stripes[k].querySelector<HTMLElement>(name);
  const grow = (el: HTMLElement | null, scale: string) => el?.animate([{ transform: scale }, { transform: 'none' }], SLIDE);
  grow(part(to, '.tm-stripe-bg'), `scaleX(${narrow / wide})`);
  grow(part(from, '.tm-stripe-bg'), `scaleX(${wide / narrow})`);
  part(from, '.tm-stripe-bg')?.animate([{ filter: 'brightness(.3)' }, { filter: 'none' }], SLIDE);
  const [big, small] = [part(to, '.tm-stripe-crest'), part(from, '.tm-stripe-crest')];
  if (!big || !small) return;
  grow(big, `scale(${small.offsetWidth / big.offsetWidth})`);
  grow(small, `scale(${big.offsetWidth / small.offsetWidth})`);
}

function Stripe({ team, on }: { team: BandTeam; on: boolean }) {
  const crest = <span className="tm-stripe-crest"><CrestFill team={team} big={on} /></span>;
  const own = { className: 'tm-stripe', style: vars({ '--c': team.out ? 'var(--out)' : team.color, '--team': team.color, '--em': team.fit.stripe }), 'data-out': team.out ? '' : undefined };
  // The chosen stripe is the team's header, not a link: it holds the captain's button.
  if (on) return (
    <li {...own} aria-current="page">
      <span aria-hidden className="tm-stripe-bg" />
      <div className="tm-stripe-clip">
        <div className="tm-panel"><Backdrop team={team} /><div className="tm-panel-words"><TeamHead team={team} /></div></div>
        {crest}
      </div>
    </li>
  );
  return (
    <li {...own}>
      <PlaceLink to={{ kind: 'team', id: team.slug }} aria-label={team.name} data-tip={team.name} className="tm-stripe-link">
        <span className="tm-stripe-bg" />
        <span className="tm-stripe-clip">
          <span aria-hidden className="tm-stripe-name">{team.name}</span>
          <span aria-hidden className="tm-stripe-name tm-stripe-tag">{team.short}</span>
          {crest}
        </span>
      </PlaceLink>
    </li>
  );
}

function StripeBand({ chosen }: { chosen: number }) {
  const { teams } = useTeams();
  const t = useTranslations('teamPage');
  const row = useRef<HTMLUListElement>(null);
  const last = useRef(chosen);
  const count = useRef(teams.length);
  const moved = useRef(false);
  useLayoutEffect(() => {
    const from = last.current;
    last.current = chosen;
    if (from !== chosen) moved.current = true;
    // A rejected team's stripe comes and goes with its page: then the places are not the same ones.
    const same = count.current === teams.length;
    count.current = teams.length;
    if (row.current && same && from !== chosen && !still()) slide(row.current, from, chosen);
  }, [chosen, teams.length]);
  const s = stripeSizes(teams.length);
  // The page a visitor comes to stands at once; only a change of team is played.
  const first = useRef(chosen);
  return (
    <nav aria-label={t('title')} className="tm-stripes tm-wide-band">
      <ul ref={row} data-moved={first.current === chosen && !moved.current ? undefined : ''} style={vars({ '--wide': s.wide, '--narrow': s.narrow, '--tile': s.tile, '--foot': s.foot, '--font': s.font, '--room': s.room })}>
        {teams.map((team, k) => <Stripe key={team.id} team={team} on={k === chosen} />)}
      </ul>
    </nav>
  );
}

/** Keeps the chosen stripe in the middle of the row: at once on arrival, then smoothly. */
function useCentered(ref: RefObject<HTMLElement>, key: string) {
  const arrived = useRef(false);
  useLayoutEffect(() => {
    const box = ref.current;
    const el = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!box || !el || !box.scrollTo) return;
    box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: arrived.current && !still() ? 'smooth' : 'auto' });
    arrived.current = true;
  }, [ref, key]);
}

/** Every team with its whole name, from the start of the row on a phone. */
function TeamPicker({ team }: { team: BandTeam }) {
  const { teams } = useTeams();
  const t = useTranslations('teamPage');
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="tm-pick" aria-haspopup="dialog" aria-label={t('allTeams')} onClick={() => setOpen(true)}><LayoutGrid aria-hidden /><span aria-hidden>{t('all')}</span></button>
      {open && (
        <PhoneSheet label={t('allTeams')} onClose={() => setOpen(false)}>
          <ul className="tm-list-all">
            {teams.map((x) => (
              <li key={x.id}>
                <PlaceLink to={{ kind: 'team', id: x.slug }} aria-current={x.id === team.id ? 'page' : undefined} data-out={x.out ? '' : undefined} style={vars({ '--c': x.out ? '#565a63' : x.color })}>
                  <span className="tm-list-crest"><Crest team={x} /></span><span className="tm-list-name">{x.name}</span>{x.group && <small>{x.group}</small>}
                </PlaceLink>
              </li>
            ))}
          </ul>
        </PhoneSheet>
      )}
    </>
  );
}

function StripeRow({ team }: { team: BandTeam }) {
  const { teams } = useTeams();
  const t = useTranslations('teamPage');
  const row = useRef<HTMLElement>(null);
  useCentered(row, team.id);
  return (
    <>
      <div className="tm-pickrow">
      <TeamPicker team={team} />
      <nav ref={row} aria-label={t('title')} className="tm-row-band">
        {teams.map((x) => (
          <PlaceLink key={x.id} to={{ kind: 'team', id: x.slug }} aria-current={x.id === team.id ? 'page' : undefined} aria-label={x.name} data-out={x.out ? '' : undefined}
            style={vars({ '--c': x.out ? 'var(--out)' : x.color })}>
            <span aria-hidden className="tm-stripe-crest"><CrestFill team={x} /></span>
            <span aria-hidden className="tm-row-name">{x.name.length <= 7 ? x.name : x.short}</span>
          </PlaceLink>
        ))}
      </nav>
      </div>
      <section className="tm-band" style={vars({ '--team': team.color })} data-out={team.out ? '' : undefined}>
        <Backdrop key={team.id} team={team} />
        <div key={`${team.id}-words`} className="tm-band-in tm-swap">
          <span className="tm-tile"><CrestFill team={team} big /></span>
          <TeamHead team={team} />
        </div>
      </section>
    </>
  );
}

/** Both bands are in the server's HTML and the style sheet shows the one that fits, so the first paint is right on both. */
export function TeamBand({ team }: { team: BandTeam }) {
  const { teams } = useTeams();
  const from = stripesFrom(teams.length);
  return (
    <>
      <style>{`@media (max-width:${from - 1}px){.tm-wide-band{display:none}}@media (min-width:${from}px){.tm-narrow-band{display:none}}`}</style>
      <StripeBand chosen={teams.indexOf(team)} />
      <div className="tm-narrow-band"><StripeRow team={team} /></div>
    </>
  );
}
