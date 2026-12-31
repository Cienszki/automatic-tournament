'use client';

// The words of Start's first screen: the tournament's title, its description, and the links row (Discord,
// Zwiastun, Regulamin, Nagrody, Inne turnieje).

import { ChevronDown, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useLayoutEffect, useState } from 'react';
import { CHAMFER_CLIP as CHAMFER } from '@/components/ui/chamfer';
import { cn } from '@/lib/utils';
import { useTournament } from '@/context/TournamentContext';
import { useSeason } from '../../../_shared/context';
import { PlaceLink, useNav } from '../../../_shared/nav';
import { DiscordIcon, useSocialLinks } from '../../../_shared/pieces/links';
import { TOURNAMENTS, type TournamentSlug } from '../../../_shared/types';
import { menuRow, Panel, usePopover } from '../Popover';

export function Words({ prizes, social }: { prizes: boolean; social: number }) {
  const { tournament } = useTournament();
  const description = tournament?.description?.replace(/\s*Zapisy do [\d.]+\s*$/i, '');
  return (
    <div className="st-words">
      <div className="st-title-row"><h2 className="st-title font-logik-extended-bold">{tournament?.heroTitle || tournament?.name}</h2>{social === 4 && <Socials />}</div>
      {description ? <p className="st-desc">{description}</p> : null}
      <LinksRow prizes={prizes} social={social} />
    </div>
  );
}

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

/** The other tournaments the organizer put together with this one, in no order of time. FIXTURE: here all of them;
 * the finished product shows the group made in the organizer's panel, and nothing when there is none. */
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

/** Where the socials stand (the picker's "Ikony social mediów", `&x-social=N`). */
export const SOCIALS = ['Same ikony zamiast przycisku', 'Pionowo przy prawej krawędzi', 'Prawy górny róg', 'Przy tytule', 'Prawy dolny róg'] as const;

/** The tournament's other places as plain icons; Discord among them only when it has no button of its own. */
export function Socials({ discord, className }: { discord?: boolean; className?: string }) {
  const links = useSocialLinks().filter((x) => discord || x.key !== 'discord');
  if (!links.length) return null;
  return <div className={cn('st-socials', className)}>{links.map(({ key, name, href, Icon }) => <a key={key} href={href} target="_blank" rel="noopener noreferrer" aria-label={name} title={name}><Icon width={22} height={22} /></a>)}</div>;
}

/** Discord, Zwiastun, Regulamin, Nagrody and Inne turnieje, on the first screen. */
function LinksRow({ prizes, social }: { prizes: boolean; social: number }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const { tournament } = useTournament();
  return (
    <div className="v9-links flex flex-wrap items-center gap-x-6 gap-y-3 text-[14px] font-semibold" style={{ color: 'var(--ink-heading)' }}>
      {social === 1 ? <Socials discord className="st-socials-big" /> : tournament?.discordUrl && (
        <a href={tournament.discordUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 px-5 h-11 font-logik-extended-bold text-[12px] uppercase tracking-wider text-white hover:brightness-110" style={{ background: '#5865F2', clipPath: CHAMFER }}>
          <DiscordIcon width={18} height={18} />{t('links.discord')}
        </a>
      )}
      {/* A phone has no corner to spare: there the icons stand in this row. */}
      {social !== 1 && social !== 4 && <Socials className="st-socials-phone" />}
      {tournament?.trailerUrl && <a href={tournament.trailerUrl} target="_blank" rel="noopener noreferrer" className="v9-link inline-flex items-center gap-2 min-h-[40px]"><Play className="w-4 h-4" aria-hidden />{t('links.trailer')}</a>}
      {season.has.rules && <PlaceLink to={{ kind: 'rules' }} className="v9-link inline-flex items-center min-h-[40px]">{t('links.rules')}</PlaceLink>}
      {prizes && season.has.prizes && <PlaceLink to={{ kind: 'prizes' }} className="v9-link inline-flex items-center min-h-[40px]">{t('links.prizes')}</PlaceLink>}
      <Editions />
    </div>
  );
}

