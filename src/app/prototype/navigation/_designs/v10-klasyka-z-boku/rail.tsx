'use client';

// v10's side navigation, 23 "Pojedyncza 2" (WP-75, the owner's choice in WP-79). A 72 px column of
// icons that never opens; only the hovered icon turns into its word, in its own place:
//   - 24 px icons in 48 px slots, 12 px from the left edge;
//   - Start: the organizer's logo (a trophy when the organizer has none); on hover, the tournament's
//     inline logo (its name when it has none). The opened logo is part of the link, so the whole of
//     it can be clicked;
//   - no live element; at the bottom the sponsor (WP-91), search and the account; nothing at the top but Start;
//   - the current page (owner, round 6): its icon in the accent colour and filled, and one accent bar
//     at the screen's edge that slides from place to place, Start's logo included (WP-80);
//   - a caster gets the caster's corner (a microphone) after the places, as a member gets Moja drużyna.
// Whatever the page shows itself (rounds, teams, stages, stats categories) is not here.
// Every row is `data-row`, its slot `data-rail-icon`; a word is `.v10r5-word` around `.v10r5-text`.

import { LogIn, Search, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useLayoutEffect, useRef } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { usePersona } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { TournamentLogo } from '../../_shared/pieces/links';
import { SponsorLink, SponsorMark, useSponsor } from '../../_shared/pieces/Sponsor';
import type { NavEntry, NavigationModel } from '../v9-klasyka';
import { Account } from '../v9-klasyka/Header';
import { PlaceIcon } from './parts';

/** The places the rail lists: the logo is always Start, so never the word "Start" as well. */
const railPlaces = (model: NavigationModel): NavEntry[] => model.places.filter((p) => p.id !== 'start');

/** Start: the organizer's logo (or a trophy) folded; the inline logo (or the name) on hover. */
function Rail5Start({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const { theme, tournament } = useTournament();
  return (
    <div className="v10r5-markrow">
      <PlaceLink to={model.home.place} aria-label={t('words.start')} aria-current={model.home.current ? 'page' : undefined} className="v10r5-start">
        <span className="v10r-slot" data-rail-icon="start">
          <span className="v10r5-glyph v10r5-startmark">
            {theme.organizerLogoUrl ? <TournamentLogo kind="organizer" height={36} /> : <Trophy className="w-6 h-6" aria-hidden />}
          </span>
        </span>
        <span className="v10r5-startwide">
          {theme.inlineLogoUrl ? <TournamentLogo height={30} className="max-w-[280px]" /> : <span className="v10r5-name">{tournament?.name}</span>}
        </span>
      </PlaceLink>
    </div>
  );
}

function Word5({ label }: { label: string }) {
  return <span className="v10r5-word" aria-hidden><span className="v10r5-text">{label}</span></span>;
}

function Place5({ entry }: { entry: NavEntry }) {
  return (
    <PlaceLink to={entry.place} aria-current={entry.current ? 'page' : undefined} aria-label={entry.label} className="v10r-row v10r-place v10r5-row" data-row="">
      <span className="v10r-slot" data-rail-icon={entry.id}><span className="v10r5-glyph"><PlaceIcon entry={entry} size={24} /></span></span>
      <Word5 label={entry.label} />
    </PlaceLink>
  );
}

/** The sponsor, as one more place: its mark for an icon, its name for a word; its own page in a new tab. */
function Sponsor5() {
  const sponsor = useSponsor();
  if (!sponsor) return null;
  return (
    <SponsorLink sponsor={sponsor} className="v10r-row v10r5-row" data-row="">
      <span className="v10r-slot" data-rail-icon="sponsor"><span className="v10r5-glyph"><SponsorMark sponsor={sponsor} size={28} /></span></span>
      <Word5 label={sponsor.name} />
    </SponsorLink>
  );
}

function Search5({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  return (
    <button type="button" onClick={model.search.open} aria-label={t('side.search')} title={`${t('side.search')} (/)`} className="v10r-row v10r5-row" data-row="">
      <span className="v10r-slot" data-rail-icon="search"><span className="v10r5-glyph"><Search className="w-6 h-6" aria-hidden /></span></span>
      <Word5 label={t('side.search')} />
    </button>
  );
}

function Account5({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const persona = usePersona();
  if (persona.key === 'guest') {
    return (
      <PlaceLink to={{ kind: 'signin' }} className="v10r-row v10r5-row" data-row="" aria-label={t('account.signIn')}>
        <span className="v10r-slot" data-rail-icon="account"><span className="v10r5-glyph v10r-ring v10r5-ring"><LogIn className="w-5 h-5" aria-hidden /></span></span>
        <Word5 label={t('account.signIn')} />
      </PlaceLink>
    );
  }
  return (
    <div className="v10r-row v10r5-row v10r5-acc" data-row="">
      <span className="v10r-slot" data-rail-icon="account"><Account align="beside" /></span>
      <Word5 label={model.account.name ?? ''} />
    </div>
  );
}

/**
 * The current page's mark at the screen's edge (owner, round 6): one accent bar beside the current
 * place's icon that slides to the new place when the page changes, so the eye follows the move. Start
 * (the logo) has it too (WP-80). It sits where it is at once on the first paint, and hides on a page
 * that is no place of the rail.
 */
function useEdgeMark(root: React.RefObject<HTMLDivElement | null>, edge: React.RefObject<HTMLSpanElement | null>, here: unknown) {
  const placed = useRef(false);
  useLayoutEffect(() => {
    const el = root.current;
    const bar = edge.current;
    if (!el || !bar) return;
    const row = el.querySelector<HTMLElement>('.v10r5-start[aria-current="page"], .v10r5-places .v10r-place[aria-current="page"]');
    const slot = row?.querySelector<HTMLElement>('.v10r-slot');
    if (!row || !slot) { bar.style.opacity = '0'; return; }
    if (!placed.current) bar.style.transition = 'none';
    // Measured on screen, then divided by the large-window zoom the rail is drawn with.
    const box = el.getBoundingClientRect();
    const z = box.height / (el.offsetHeight || 1) || 1;
    const y = (slot.getBoundingClientRect().top - box.top) / z + (slot.offsetHeight - bar.offsetHeight) / 2;
    bar.style.translate = `0 ${Math.round(y)}px`;
    bar.style.opacity = '1';
    if (!placed.current) { placed.current = true; requestAnimationFrame(() => { bar.style.transition = ''; }); }
  }, [root, edge, here]);
}

/** The rail: Start, the places, then search and the account at the bottom. */
export function Rail5({ model }: { model: NavigationModel }) {
  const t = useTranslations('v9');
  const root = useRef<HTMLDivElement>(null);
  const edge = useRef<HTMLSpanElement>(null);
  useEdgeMark(root, edge, model.here);
  const rows = railPlaces(model).length + (useSponsor() ? 3 : 2);
  return (
    <nav aria-label={t('phone.tabs')} className="relative h-full">
      <div ref={root} className="v10r v10r5 v10r5-single" style={{ ['--rows' as string]: rows }}>
        <span ref={edge} aria-hidden className="v10r5-edge" />
        <Rail5Start model={model} />
        <div className="v10r5-places">
          {railPlaces(model).map((p) => <Place5 key={p.id} entry={p} />)}
        </div>
        <div className="v10r-bottom">
          <Sponsor5 />
          <Search5 model={model} />
          <Account5 model={model} />
        </div>
      </div>
    </nav>
  );
}
