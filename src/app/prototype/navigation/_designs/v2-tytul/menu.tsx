'use client';

// The unfolded title: the list of words, as large as fits, each with its living fact in one column;
// beside it the hero (on Start) or the children of the word under the pointer; under it the quiet
// row (the description, Discord, socials, the sponsor and the small words).

import { ChevronRight, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useRef } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { Pane, TeamCrest } from '../../_shared/pieces/basics';
import { HeroMedia } from '../../_shared/pieces/HeroMedia';
import { DiscordIcon, SocialLinks, Sponsors, TournamentLogo } from '../../_shared/pieces/links';
import { words as dateWords } from '../../_shared/season/time';
import { Youtube } from 'lucide-react';
import { useWordSize } from './parts';
import type { Kid, Word } from './words';

export interface MenuProps {
  words: Word[];
  small: Word[];
  open: boolean;
  home: boolean;
  phone: boolean;
  /** The word of the current place. */
  here: string | null;
  lit: string | null;
  light: (key: string | null) => void;
  kids: Kid[] | null;
  previewing: boolean;
  kidsCrests: boolean;
  /** Children are open on the phone (they take the room above the list). */
  phoneKids: string | null;
  setPhoneKids: (key: string | null) => void;
  choose: () => void;
  barHeight: number;
  search: () => void;
}

function Row({ w, i, n, here, lit, open, phone, light, choose, onKids }: { w: Word; i: number; n: number; here: boolean; lit: boolean; open: boolean; phone: boolean; light: (k: string | null) => void; choose: () => void; onKids?: () => void }) {
  const tt = useTranslations('v2');
  return (
    <li className="contents">
      <PlaceLink to={w.place} onClick={choose} onMouseEnter={() => light(w.key)} onFocus={() => light(w.key)}
        className={cn('tt-row outline-none', phone ? 'flex flex-col justify-center min-h-[48px] py-[calc(var(--ws)*0.16)]' : 'col-span-2 grid grid-cols-subgrid items-baseline py-[calc(var(--ws)*0.11)]')}
        style={{ ['--i' as string]: phone ? n - i : i, ['--fold' as string]: phone ? (n - i) * 14 : -(i + 1) * 14 }} data-here={here || undefined} data-lit={lit || undefined}>
        <span className="relative pr-[0.5em] font-logik-extended-bold uppercase tt-word" style={{ color: w.lead ? 'var(--mark)' : 'var(--ink-title)' }}>
          <span data-w={w.key} data-on={open ? '' : undefined} style={w.key === 'account' ? { fontSize: 'calc(var(--ws) * var(--ws-own, 1))' } : undefined}>{w.label}</span>
          <span aria-hidden className="tt-rule absolute left-0 right-[0.5em] -bottom-[0.14em] h-[2px]" style={{ background: w.live ? 'var(--live)' : 'var(--accent)' }} />
        </span>
        {w.fact && <span className={cn('min-w-0 line-clamp-2 tabular-nums leading-snug', phone ? 'text-[13px] mt-1' : 'text-[clamp(14px,1.15vw,30px)]')} style={{ color: 'var(--ink-muted)' }}>{w.fact}</span>}
        {!phone && !w.fact && <span />}
      </PlaceLink>
      {phone && (onKids ? (
        <button type="button" onClick={onKids} aria-label={`${tt('more')}: ${w.label}`} className="tt-row self-center w-11 h-11 grid place-items-center" style={{ color: 'var(--ink-muted)', ['--i' as string]: n - i, ['--fold' as string]: (n - i) * 14 }}>
          <ChevronRight className="w-5 h-5" aria-hidden />
        </button>
      ) : <span />)}
    </li>
  );
}

export function KidsPanel({ kids, crests, shown, choose, phone }: { kids: Kid[]; crests: boolean; shown: boolean; choose: () => void; phone: boolean }) {
  return (
    <div className="tt-side h-full min-h-0 overflow-y-auto nav-scroll" data-shown={shown}>
      {crests ? (
        <ul className="grid gap-x-2 gap-y-3" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${phone ? 84 : 112}px, 1fr))` }}>
          {kids.map((k, i) => (
            <li key={k.key} className="tt-kid min-w-0" style={{ ['--i' as string]: i }}>
              <PlaceLink to={k.place} onClick={choose} className="tt-k group flex flex-col items-center gap-1.5 py-2 outline-none hover:bg-[var(--wash)] focus-visible:bg-[var(--wash)]">
                <TeamCrest team={k.team} size={phone ? 44 : 56} />
                <span className="w-full px-1 text-center text-[12px] font-semibold leading-tight [overflow-wrap:anywhere] line-clamp-2" style={{ color: 'var(--ink)' }}>{k.label}</span>
              </PlaceLink>
            </li>
          ))}
        </ul>
      ) : (
        <ul className={cn('grid gap-x-8', phone ? 'grid-cols-1' : kids.length > 12 ? 'grid-cols-2' : 'grid-cols-1')}>
          {kids.map((k, i) => (
            <li key={k.key} className="tt-kid min-w-0" style={{ ['--i' as string]: i, borderBottom: '1px solid var(--line)' }}>
              <PlaceLink to={k.place} onClick={choose} className="tt-k group flex items-baseline gap-3 py-[0.55em] outline-none" style={{ fontSize: phone ? 17 : 'clamp(15px, 1.25vw, 24px)' }}>
                <span className="min-w-0 truncate font-logik-extended-bold uppercase group-hover:text-[var(--ink-heading)] group-focus-visible:text-[var(--ink-heading)] aria-[current=page]:text-[var(--mark)]" style={{ color: 'var(--ink)' }}>
                  <span data-w={k.key} data-on={shown ? '' : undefined}>{k.label}</span>
                </span>
                {k.live && <span className="nav-live-dot w-2 h-2 rounded-full shrink-0 self-center" style={{ background: 'var(--live)' }} />}
                {k.sub && <span className="ml-auto shrink-0 text-[13px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{k.sub}</span>}
              </PlaceLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Quiet({ small, home, choose, phone, open }: { small: Word[]; home: boolean; choose: () => void; phone: boolean; open: boolean }) {
  const { tournament } = useTournament();
  return (
    <div className={cn('tt-fade flex flex-wrap items-end gap-x-10 gap-y-4', phone ? 'flex-col items-start' : '')}>
      {home && (
        <div className={cn("min-w-0 max-w-[60ch]", !phone && "basis-[34rem] grow-[2]")}>
          <h2 className="font-logik-extended-bold uppercase text-[15px] tracking-[0.06em] mb-1.5" style={{ color: 'var(--ink-heading)' }}>{tournament?.heroTitle || tournament?.name}</h2>
          <p className="text-[14px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>{tournament?.description?.replace(/\s*Zapisy do [\d.]+\s*$/i, '')}</p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[14px]">
        {home && tournament?.discordUrl && <a href={tournament.discordUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 py-2 font-semibold hover:underline underline-offset-4" style={{ color: 'var(--ink)' }}><DiscordIcon width={18} height={18} style={{ color: '#5865F2' }} />Discord</a>}
        {home && tournament?.trailerUrl && <a href={tournament.trailerUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 py-2 font-semibold hover:underline underline-offset-4" style={{ color: 'var(--ink)' }}><Youtube className="w-[18px] h-[18px]" style={{ color: '#e5342b' }} aria-hidden />Zwiastun</a>}
        <SocialLinks size={20} className="gap-1" />
        {home && <Sponsors height={30} />}
      </div>
      <ul className={cn('flex flex-wrap items-center gap-x-6 gap-y-1 text-[14px]', !phone && 'ml-auto')}>
        {small.map((w) => (
          <li key={w.key}>
            <PlaceLink to={w.place} onClick={choose} className="tt-k inline-block py-2 hover:underline underline-offset-4" style={{ color: w.key === 'admin' || w.key === 'caster' ? 'var(--ink-heading)' : 'var(--ink-muted)' }}>
              <span data-w={w.key} data-on={open ? '' : undefined} className="font-semibold">{w.label}</span>
            </PlaceLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Menu(p: MenuProps) {
  const season = useSeason();
  const tt = useTranslations('v2');
  const list = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const { words, phone, home } = p;
  const sideShown = !!p.kids && (!phone || p.phoneKids !== null);
  useWordSize(list, measure, {
    rows: words.length, share: phone ? 0.86 : 0.6, max: phone ? 40 : 150, min: phone ? 20 : 26, rowHeight: phone ? 1.75 : 1.3,
    key: words.map((w) => w.label).join('|') + phone, fixedHeight: phone ? Math.min(620, Math.max(300, (typeof window === 'undefined' ? 700 : window.innerHeight) * 0.68)) : undefined,
  });
  const rows = (
    <ol className={cn('grid gap-x-[1.2em] relative', phone ? 'grid-cols-[minmax(0,1fr)_44px] gap-x-2' : 'grid-cols-[max-content_minmax(0,1fr)]')}>
      {words.map((w, i) => (
        <Row key={w.key} w={w} i={i} n={words.length} here={p.here === w.key} lit={p.lit === w.key} open={p.open} phone={phone} light={p.light} choose={p.choose}
          onKids={w.kids?.length ? () => p.setPhoneKids(p.phoneKids === w.key ? null : w.key) : undefined} />
      ))}
    </ol>
  );
  const measurer = (
    <div ref={measure} aria-hidden className="absolute left-0 top-0 invisible pointer-events-none" style={{ fontSize: 100 }}>
      {words.map((w) => <span key={w.key} data-own={w.key === 'account' ? '' : undefined} className="font-logik-extended-bold uppercase tt-word inline-block whitespace-nowrap" style={{ fontSize: 100, lineHeight: 1 }}>{w.label}</span>)}
    </div>
  );
  const sr = home ? <h1 data-screen-title tabIndex={-1} className="sr-only">{season.world.bundle.config.name}</h1> : null;

  if (phone) {
    return (
      <nav aria-label={season.world.bundle.config.name} className="tt-menu fixed inset-0 z-[6] overflow-y-auto overflow-x-hidden nav-scroll" data-open={p.open}
        style={{ background: home ? 'transparent' : 'color-mix(in srgb, var(--surface) 94%, transparent)', paddingBottom: home ? 0 : p.barHeight }}>
        {sr}
        <div className="min-h-full flex flex-col">
          {home && <div className="tt-fade shrink-0 px-4 pt-4"><Pane><HeroMedia /></Pane></div>}
          <div className="flex-1 min-h-[1rem]" />
          {p.kids && sideShown && <div className="px-4 pb-3 max-h-[45dvh] min-h-0"><KidsPanel kids={p.kids} crests={p.kidsCrests} shown choose={p.choose} phone /></div>}
          <div ref={list} className="relative px-4 pb-4">
            <button type="button" onClick={p.search} className="tt-row w-full h-12 mb-1 flex items-center gap-3 text-[15px]" style={{ color: 'var(--ink-muted)', borderBottom: '1px solid var(--line)', ['--i' as string]: words.length + 1, ['--fold' as string]: (words.length + 1) * 14 }}>
              <Search className="w-5 h-5" aria-hidden />{tt('search')}
            </button>
            {measurer}{rows}
          </div>
          {home && <div className="px-4 pb-8 pt-4" style={{ borderTop: '1px solid var(--line)' }}><Quiet small={p.small} home choose={p.choose} phone open={p.open} /></div>}
          {!home && <div className="px-4 pb-3"><Quiet small={p.small} home={false} choose={p.choose} phone open={p.open} /></div>}
        </div>
      </nav>
    );
  }

  return (
    <nav aria-label={season.world.bundle.config.name} className="tt-menu fixed inset-0 z-[6] grid grid-rows-[minmax(0,1fr)_auto] grid-cols-[minmax(0,58fr)_minmax(0,42fr)] min-[1700px]:grid-cols-[minmax(0,50fr)_minmax(0,50fr)]" data-open={p.open}
      onMouseLeave={() => p.light(null)}>
      {sr}
      {home && (
        <button type="button" onClick={p.search} aria-label={tt('searchLabel')} title={tt('searchLabel')} className="tt-fade absolute right-[clamp(16px,2vw,40px)] top-0 z-10 w-11 grid place-items-center" style={{ height: p.barHeight, color: 'var(--ink-muted)' }}>
          <Search className="w-5 h-5" aria-hidden />
        </button>
      )}
      {home && (
        <div className="tt-fade absolute left-[clamp(24px,5.5vw,140px)] top-0 flex items-center gap-3 text-[clamp(13px,1vw,18px)]" style={{ height: p.barHeight, color: 'var(--ink-muted)' }}>
          <TournamentLogo kind="organizer" height={Math.round(p.barHeight * 0.36)} className="rounded-full" />
          <span className="first-letter:uppercase">{(() => { const d = dateWords(season.now, season.zone); return `${d.weekdayLong}, ${d.dateLong}`; })()}</span>
        </div>
      )}
      <div ref={list} className="relative min-h-0 flex flex-col justify-center pl-[clamp(24px,5.5vw,140px)] pr-6" style={{ paddingTop: p.barHeight, paddingBottom: 12 }}>
        {measurer}
        {rows}
      </div>
      <div className="relative min-h-0" style={{ paddingTop: home ? 0 : p.barHeight }}>
        {home && (
          <div className="tt-side absolute inset-0 grid place-items-center pr-[clamp(16px,3vw,64px)] pl-4" data-shown={!sideShown && !p.previewing}>
            <Pane className="h-full max-h-full py-[6%]"><HeroMedia className="h-full" /></Pane>
          </div>
        )}
        {p.kids && (
          <div className="absolute inset-0 flex flex-col justify-center pr-[clamp(24px,5vw,120px)] pl-6" style={{ paddingTop: home ? p.barHeight : 0, paddingBottom: 12 }}>
            <div className="min-h-0 max-h-full"><KidsPanel kids={p.kids} crests={p.kidsCrests} shown={sideShown} choose={p.choose} phone={false} /></div>
          </div>
        )}
      </div>
      <div className="col-span-2 px-[clamp(24px,5.5vw,140px)] pb-5 pt-4" style={{ borderTop: '1px solid var(--line)' }}>
        <Quiet small={p.small} home={home} choose={p.choose} phone={false} open={p.open} />
      </div>
    </nav>
  );
}
