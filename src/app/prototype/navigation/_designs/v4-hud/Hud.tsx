'use client';

// The HUD itself: the portrait of the selected unit with its level and squad, its numbers, its
// abilities with their keys, cooldowns and charges, the health and mana bars, the inventory of the
// last places, the shop's gold button and the talent tree. Three objects on the bottom edge.

import { Bell, Pin } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { heroRender } from '@/lib/stats-lab/heroes';
import { useLogoColor } from '@/components/teams-section/fit';
import { useNotifications, useNow, usePersona, useSeason } from '../../_shared/context';
import { useKept } from '../../_shared/kept';
import { PlaceLink, useNav, useReducedMotion } from '../../_shared/nav';
import { parsePath, pathOf, BASE, type Place } from '../../_shared/places';
import { PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { TournamentLogo } from '../../_shared/pieces/links';
import { titleOf } from '../../_shared/season/resolve';
import { statsPlayer } from '../../_shared/pieces/team';
import { t as shared } from '../../_shared/text';
import { Cooldown, HeroIcon, TeamCrestIcon } from './bits';
import { ABILITY, ITEM, abilityIcon, itemIcon } from './icons';
import { Tip } from './tips';
import { useIsHere, type Ability, type Unit } from './units';

/* eslint-disable @next/next/no-img-element -- the game's own art */

/** Text colours for the HUD's dark metal on either theme. */
export const DARK: React.CSSProperties = {
  ['--ink' as string]: '#f1eee8', ['--ink-muted' as string]: 'rgba(241,238,232,.62)', ['--ink-heading' as string]: '#fff', ['--ink-title' as string]: '#fff',
  ['--line' as string]: 'rgba(255,255,255,.12)', ['--line-strong' as string]: 'rgba(255,255,255,.24)', ['--wash' as string]: 'rgba(255,255,255,.07)', color: '#f1eee8',
};

const left = (ms: number): string => {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s >= 86400 * 2) return `${Math.round(s / 86400)}d`;
  if (s >= 3600) return `${Math.round(s / 3600)}h`;
  if (s >= 60) return `${Math.ceil(s / 60)}m`;
  return `${s}`;
};

export function AbilityIcon({ a }: { a: Ability }) {
  return typeof a.icon === 'string' ? <img src={a.icon} alt="" draggable={false} className="h-full w-full object-cover" /> : <>{a.icon}</>;
}

/** A name's size under an ability: its longest word fits on one line, so no word ever breaks. */
const labelSize = (label: string): number => Math.min(10.5, 112 / Math.max(...label.split(/\s+/).map((w) => w.length)));

/** One ability: the icon in its well, the key, the charge, the cooldown, the name under it, the tooltip over it. */
export function AbilityButton({ a, size, tipSide = 'top', label = true }: { a: Ability; size: number; tipSide?: 'top' | 'left'; label?: boolean }) {
  const t = useTranslations('v4');
  const isHere = useIsHere();
  const here = isHere(a);
  const now = useNow(1000);
  const cd = a.cooldown && a.cooldown.to > now ? Math.min(1, (a.cooldown.to - now) / Math.max(1, a.cooldown.to - a.cooldown.from)) : 0;
  const face = (
    <>
      <span className={cn('hud-well relative block overflow-hidden', a.ultimate && 'hud-ult', here && 'hud-here', a.ready && 'hud-ready')} style={{ width: size, height: size }}>
        <AbilityIcon a={a} />
        <Cooldown share={cd} />
        {cd > 0 && <span className="absolute inset-0 grid place-items-center font-bold tabular-nums text-white text-[15px] [text-shadow:0_1px_3px_#000]">{left(a.cooldown!.to - now)}</span>}
        {a.ready && <span aria-hidden className="hud-glow absolute inset-0" />}
        <span aria-hidden className="absolute left-0 top-0 min-w-[16px] h-[16px] px-[3px] grid place-items-center text-[10px] font-bold uppercase leading-none" style={{ background: 'rgba(0,0,0,.78)', color: '#fff' }}>{a.key}</span>
        {a.charge !== undefined && a.charge !== null && <span aria-hidden className="absolute right-0.5 bottom-0.5 min-w-[17px] h-[17px] px-1 grid place-items-center rounded-sm text-[11px] font-bold tabular-nums leading-none text-white" style={{ background: 'rgba(0,0,0,.8)', boxShadow: '0 0 0 1px rgba(255,255,255,.25)' }}>{a.charge}</span>}
      </span>
      {label && <span className="mt-1 -mx-1 block h-[26px] overflow-hidden text-center font-semibold leading-[13px] hyphens-none" style={{ width: 'calc(100% + 8px)', fontSize: labelSize(a.label), color: here ? 'var(--hud-gold)' : 'var(--ink-muted)' }}>{a.label}</span>}
    </>
  );
  const cls = 'hud-press block outline-none';
  const control = a.to ? <PlaceLink to={a.to} query={a.query} aria-label={a.label} aria-keyshortcuts={a.key.toUpperCase()} className={cls}>{face}</PlaceLink>
    : a.href ? <a href={a.href} target="_blank" rel="noopener noreferrer" aria-label={a.label} aria-keyshortcuts={a.key.toUpperCase()} className={cls}>{face}</a>
      : <span className={cn(cls, 'opacity-50')}>{face}</span>;
  return (
    <div className="group/ab relative" style={{ width: size }}>
      {control}
      <div role="tooltip" className={cn('hud-tip absolute z-[5] w-[260px]', tipSide === 'top' ? 'bottom-full left-1/2 -translate-x-1/2 pb-3' : 'right-full bottom-0 pr-3')}>
        <div className="hud-tip-in" style={DARK}>
          <div className="flex items-center gap-2 px-3 py-2" style={{ background: 'linear-gradient(90deg, color-mix(in srgb, var(--accent) 55%, #15151b), #15151b)' }}>
            <span className="flex-1 font-logik-extended-bold text-[14px] truncate">{a.label}</span>
            <kbd className="text-[11px] font-bold px-1.5" style={{ border: '1px solid rgba(255,255,255,.35)' }}>{a.key.toUpperCase()}</kbd>
          </div>
          {a.tip && <div className="px-3 py-2.5"><Tip a={a} /></div>}
          {cd > 0 && <p className="px-3 pb-2 text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{t('starts')} {left(a.cooldown!.to - now)}</p>}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- portrait

function TeamGlow({ team, children }: { team: Unit['team']; children?: React.ReactNode }) {
  const color = useLogoColor(team?.logoUrl ?? undefined) ?? 'var(--accent)';
  return <span className="absolute inset-0 grid place-items-center" style={{ background: `radial-gradient(circle at 50% 45%, color-mix(in srgb, ${color} 55%, #111) , #07070a 72%)` }}>{children}</span>;
}

function PlayerPortrait({ unit }: { unit: Unit }) {
  const season = useSeason();
  const reduced = useReducedMotion();
  const p = unit.player!;
  const top = statsPlayer(season, p.id)?.heroes[0]?.heroId ?? p.recentHeroes[0]?.[0] ?? 0;
  const png = top ? heroRender(top) : undefined;
  const webm = png?.replace(/\.png$/, '.webm');
  return (
    <TeamGlow team={unit.team}>
      {png && (reduced || !webm
        ? <img src={png} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: '50% 18%', transform: 'scale(1.9) translateY(12%)' }} />
        : <video key={webm} src={webm} poster={png} autoPlay muted loop playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: '50% 18%', transform: 'scale(1.9) translateY(12%)' }} />)}
      <PlayerAvatar player={p} size={34} className="absolute left-1.5 bottom-1.5 ring-2 ring-black/70" />
    </TeamGlow>
  );
}

export function PortraitArt({ unit }: { unit: Unit }) {
  const season = useSeason();
  switch (unit.kind) {
    case 'player': return <PlayerPortrait unit={unit} />;
    case 'team': case 'mine': return <TeamGlow team={unit.team}><TeamCrest team={unit.team} size={120} className="!w-[72%] !h-[72%] drop-shadow-[0_8px_20px_rgba(0,0,0,.7)]" /></TeamGlow>;
    case 'match': {
      const m = unit.match!;
      return (
        <span className="absolute inset-0" style={{ background: '#07070a' }}>
          <span className="absolute inset-0" style={{ clipPath: 'polygon(0 0, 62% 0, 38% 100%, 0 100%)' }}><TeamCrestIcon team={season.team(m.a)} /></span>
          <span className="absolute inset-0" style={{ clipPath: 'polygon(62% 0, 100% 0, 100% 100%, 38% 100%)' }}><TeamCrestIcon team={season.team(m.b)} /></span>
        </span>
      );
    }
    default:
      return (
        <span className="absolute inset-0 grid place-items-center overflow-hidden" style={{ background: 'radial-gradient(circle at 50% 45%, color-mix(in srgb, var(--accent) 45%, #111), #07070a 70%)' }}>
          <span aria-hidden className="hud-rays absolute inset-[-40%]" />
          <TournamentLogo kind="organizer" height={96} className="relative rounded-full !w-[66%] !h-[66%] drop-shadow-[0_8px_20px_rgba(0,0,0,.7)]" />
        </span>
      );
  }
}

/** The level in a ring that fills with experience. */
function Level({ unit, size = 34 }: { unit: Unit; size?: number }) {
  if (unit.level === null) return null;
  const xp = Math.round((unit.xp ?? 0) * 360);
  return (
    <span className="absolute grid place-items-center rounded-full font-bold tabular-nums text-white" style={{ right: -8, bottom: -8, width: size, height: size, background: unit.xp !== null ? `conic-gradient(#e7c35a ${xp}deg, rgba(255,255,255,.15) ${xp}deg)` : '#e7c35a', padding: 3 }}>
      <span className="grid h-full w-full place-items-center rounded-full text-[14px]" style={{ background: '#121217' }}>{unit.level}</span>
    </span>
  );
}

export function Portrait({ unit, size }: { unit: Unit; size: number }) {
  const t = useTranslations('v4');
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div key={unit.id} className="hud-flip hud-portrait absolute inset-0 overflow-hidden"><PortraitArt unit={unit} /></div>
      {unit.kind !== 'tournament' && (
        <PlaceLink to={{ kind: 'start' }} title={t('unit.deselect')} aria-label={t('unit.deselect')} className="hud-press absolute -left-2 -top-2 w-8 h-8 rounded-full overflow-hidden ring-2 ring-black/60" style={{ background: '#111' }}>
          <TournamentLogo kind="organizer" height={32} className="rounded-full" />
        </PlaceLink>
      )}
      <Level unit={unit} />
    </div>
  );
}

/** A team's players, standing above the portrait as the team's own units. */
export function Squad({ unit, className }: { unit: Unit; className?: string }) {
  const team = unit.team;
  if (!team || (unit.kind !== 'team' && unit.kind !== 'player')) return null;
  return (
    <ul className={cn('flex gap-1', className)}>
      {team.players.filter((p) => !p.substitute).slice(0, 5).map((p) => {
        const on = unit.player?.id === p.id;
        return (
          <li key={p.id}>
            <PlaceLink to={p.place} title={p.name} aria-label={p.name} className="hud-press block rounded-full" style={{ boxShadow: on ? '0 0 0 2px #e7c35a' : '0 0 0 1px rgba(0,0,0,.6)' }}>
              <PlayerAvatar player={p} size={30} />
            </PlaceLink>
          </li>
        );
      })}
    </ul>
  );
}

const STAT_ICONS = [
  <path key="s" d="M3 13 13 3h3v3L6 16l-1 3-2-2 3-1z" />, // sword
  <path key="a" d="M10 2 4 4v5c0 4 3 7 6 9 3-2 6-5 6-9V4z" />, // shield
  <path key="m" d="M4 15h11l2-3-4-1-2-6H7l-1 6-2 1z" />, // boot
];

export function StatBlock({ unit }: { unit: Unit }) {
  if (!unit.stats.length) return null;
  return (
    <ul className="grid gap-1.5 w-[112px] shrink-0">
      {unit.stats.map((s, i) => (
        <li key={s.k} title={s.k} className="flex items-center gap-2 text-[13px] tabular-nums">
          <svg viewBox="0 0 20 20" aria-hidden className="w-4 h-4 shrink-0" fill="none" stroke="var(--hud-gold)" strokeWidth="1.6" strokeLinejoin="round">{STAT_ICONS[i]}</svg>
          <span className="sr-only">{s.k}</span><span className="truncate font-bold">{s.v}</span>
        </li>
      ))}
    </ul>
  );
}

export function Bars({ unit }: { unit: Unit }) {
  const t = useTranslations('v4');
  const bar = (v: Unit['hp'], color: string, dark: string) => v && (
    <span className="relative block h-[15px] overflow-hidden" style={{ background: dark, boxShadow: 'inset 0 1px 2px rgba(0,0,0,.6)' }}>
      <span className="absolute inset-y-0 left-0 w-full origin-left transition-transform duration-500" style={{ transform: `scaleX(${v.b ? v.a / v.b : 0})`, background: color }} />
      <span className="relative grid h-full place-items-center text-[11px] font-bold tabular-nums leading-none text-white [text-shadow:0_1px_2px_#000]">{t('hp', { a: v.a, b: v.b })}</span>
    </span>
  );
  return <div className="grid gap-[3px]">{bar(unit.hp, 'linear-gradient(#5ccf5a, #2c8a2a)', '#10260f')}{bar(unit.mana, 'linear-gradient(#5aa9ef, #2a5fb3)', '#0d1a2e')}</div>;
}

// ---------------------------------------------------------------- inventory

interface Bag { recent: string[]; pinned: string[] }

export function useInventory(): { slots: (Place | null)[]; pinned: Set<string>; toggle: (p: Place) => void } {
  const nav = useNav();
  const [bag, setBag] = useKept<Bag>(`v4-inventory-${nav.choice.t}`, { recent: [], pinned: [] });
  const here = pathOf(nav.place);
  useEffect(() => {
    if (nav.place.kind === 'start' || nav.place.kind === 'unknown') return;
    if (bag.recent[0] === here) return;
    setBag({ ...bag, recent: [here, ...bag.recent.filter((x) => x !== here)].slice(0, 12) });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per place
  }, [here]);
  return useMemo(() => {
    const list = [...bag.pinned, ...bag.recent.filter((x) => !bag.pinned.includes(x))].slice(0, 6);
    const slots: (Place | null)[] = Array.from({ length: 6 }, (_, i) => (list[i] !== undefined ? parsePath(`${BASE}${list[i]}`) : null));
    const toggle = (p: Place) => { const k = pathOf(p); setBag({ ...bag, pinned: bag.pinned.includes(k) ? bag.pinned.filter((x) => x !== k) : [k, ...bag.pinned].slice(0, 6) }); };
    return { slots, pinned: new Set(bag.pinned), toggle };
  }, [bag, setBag]);
}

/** The art of a place: a crest, a face, an ability or an item. */
export function PlaceArt({ place }: { place: Place }) {
  const season = useSeason();
  switch (place.kind) {
    case 'team': return <TeamCrestIcon team={season.team(place.id)} />;
    case 'player': { const p = season.player(place.team, place.id); return <span className="grid h-full w-full place-items-center" style={{ background: '#111' }}><PlayerAvatar player={p} size={34} /></span>; }
    case 'match': { const m = season.match(place.id); return m ? <span className="flex h-full w-full" style={{ background: '#111' }}><span className="w-1/2"><TeamCrestIcon team={season.team(m.a)} /></span><span className="w-1/2"><TeamCrestIcon team={season.team(m.b)} /></span></span> : null; }
    case 'stats-page': return <img src={itemIcon(ITEM[place.id] ?? 'gem')} alt="" className="h-full w-full object-cover" />;
    case 'stats': case 'stats-advanced': return <img src={itemIcon('gem')} alt="" className="h-full w-full object-cover" />;
    case 'group': case 'tables': return <img src={abilityIcon(ABILITY.tables)} alt="" className="h-full w-full object-cover" />;
    case 'schedule': return <img src={abilityIcon(ABILITY.schedule)} alt="" className="h-full w-full object-cover" />;
    case 'teams': return <img src={abilityIcon(ABILITY.teams)} alt="" className="h-full w-full object-cover" />;
    case 'swiss': return <img src={abilityIcon(ABILITY.swiss)} alt="" className="h-full w-full object-cover" />;
    case 'lan': return <img src={abilityIcon(ABILITY.lan)} alt="" className="h-full w-full object-cover" />;
    case 'bracket': return <img src={abilityIcon(ABILITY.bracket)} alt="" className="h-full w-full object-cover" />;
    case 'prep': return <img src={abilityIcon(ABILITY.prep)} alt="" className="h-full w-full object-cover" />;
    case 'cards': case 'card-game': return <img src={abilityIcon(ABILITY.cards)} alt="" className="h-full w-full object-cover" />;
    case 'pickem': return <img src={abilityIcon(ABILITY.pickem)} alt="" className="h-full w-full object-cover" />;
    case 'fantasy': return <img src={abilityIcon(ABILITY.fantasy)} alt="" className="h-full w-full object-cover" />;
    case 'account': case 'notifications': case 'signin': return <AccountArt />;
    case 'rules': case 'prizes': case 'privacy': case 'editions': return <img src={itemIcon('tome_of_knowledge')} alt="" className="h-full w-full object-cover" />;
    default: return <span className="grid h-full w-full place-items-center text-[11px] font-bold" style={{ background: '#16161c' }}>{titleOf(season, place).slice(0, 3)}</span>;
  }
}

function AccountArt() {
  const persona = usePersona();
  return <span className="grid h-full w-full place-items-center" style={{ background: '#111' }}><PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={34} /></span>;
}

export function Inventory({ cols = 3, w = 54 }: { cols?: number; w?: number }) {
  const t = useTranslations('v4');
  const season = useSeason();
  const { slots, pinned, toggle } = useInventory();
  const h = Math.round((w * 64) / 88);
  return (
    <ul aria-label={t('inventory.title')} className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${cols}, ${w}px)` }}>
      {slots.map((p, i) => (
        <li key={i} className="hud-slot relative" style={{ width: w, height: h }}>
          {p ? (
            <PlaceLink to={p} title={titleOf(season, p)} aria-keyshortcuts={String(i + 1)} onContextMenu={(e) => { e.preventDefault(); toggle(p); }} className="hud-press block h-full w-full overflow-hidden">
              <PlaceArt place={p} />
              <span aria-hidden className="absolute left-0 top-0 px-[3px] text-[9px] font-bold leading-[12px] text-white" style={{ background: 'rgba(0,0,0,.7)' }}>{i + 1}</span>
              {pinned.has(pathOf(p)) && <Pin aria-hidden className="absolute right-0.5 top-0.5 w-3 h-3 text-[#e7c35a]" />}
              <span className="sr-only">{titleOf(season, p)}</span>
            </PlaceLink>
          ) : <span className="sr-only">{t('inventory.empty')}</span>}
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------- you

export function YouFrame({ compact }: { compact?: boolean }) {
  const t = useTranslations('v4');
  const persona = usePersona();
  const unread = useNotifications().filter((n) => n.unread).length;
  if (persona.key === 'guest') return <PlaceLink to={{ kind: 'signin' }} className="hud-press hud-btn px-3 h-9 grid place-items-center text-[13px] font-bold whitespace-nowrap">{t('you.signIn')}</PlaceLink>;
  return (
    <div className={cn('flex items-center gap-1.5', compact ? 'flex-row' : 'flex-col')}>
      <PlaceLink to={{ kind: 'account', tab: 'profile' }} title={persona.name ?? ''} className="hud-press relative block rounded-full" style={{ boxShadow: '0 0 0 2px #e7c35a' }}>
        <PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={compact ? 34 : 40} />
      </PlaceLink>
      <PlaceLink to={{ kind: 'notifications' }} aria-label={t('you.bell', { n: unread })} title={t('you.bell', { n: unread })} className="hud-press relative grid place-items-center w-8 h-8">
        <Bell className="w-[17px] h-[17px]" aria-hidden />
        {unread > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full grid place-items-center text-[10px] font-bold text-white" style={{ background: 'var(--live)' }}>{unread}</span>}
      </PlaceLink>
      {persona.isCaster && <PlaceLink to={{ kind: 'caster' }} className="hud-press hud-btn px-2 h-7 grid place-items-center text-[11px] font-bold whitespace-nowrap">{shared('places.caster')}</PlaceLink>}
      {persona.isOrganizer && <PlaceLink to={{ kind: 'admin' }} className="hud-press hud-btn px-2 h-7 grid place-items-center text-[11px] font-bold whitespace-nowrap">{shared('places.admin')}</PlaceLink>}
    </div>
  );
}

// ---------------------------------------------------------------- gold and talents

export function ShopButton({ onClick, open }: { onClick: () => void; open: boolean }) {
  const t = useTranslations('v4');
  const season = useSeason();
  const fresh = useMemo(() => (season.hasStats ? recordsThisWeek(season) : 0), [season]);
  return (
    <button type="button" onClick={onClick} aria-expanded={open} aria-keyshortcuts="B" title={t('shop.fresh', { n: fresh })}
      className="hud-press hud-gold flex items-center justify-center gap-2 h-9 px-3 font-bold text-[14px] tabular-nums">
      <svg viewBox="0 0 20 20" aria-hidden className="w-4 h-4"><circle cx="10" cy="10" r="8" fill="#f2cf5b" stroke="#8a6a12" strokeWidth="1.5" /><circle cx="10" cy="10" r="4" fill="none" stroke="#8a6a12" strokeWidth="1.2" /></svg>
      <span>{t('shop.open')}</span>
      {fresh > 0 && <span className="min-w-[18px] h-[18px] px-1 rounded-full grid place-items-center text-[11px] text-black" style={{ background: '#f2cf5b' }}>{fresh}</span>}
    </button>
  );
}

function recordsThisWeek(season: ReturnType<typeof useSeason>): number {
  const week = season.now - 7 * 86400_000;
  return season.model.games.filter((g) => g.start * 1000 > week).length ? Math.min(9, countFresh(season, week)) : 0;
}
function countFresh(season: ReturnType<typeof useSeason>, since: number): number {
  // Records whose holder's game was played this week.
  let n = 0;
  for (const key of ['kills', 'assists', 'gpm', 'heroDamage', 'netWorth', 'lastHits', 'xpm', 'towerDamage', 'heroHealing'] as const) {
    const best = season.model.perfs.reduce<{ v: number; at: number }>((b, p) => { const v = (p as unknown as Record<string, number>)[key] ?? 0; return v > b.v ? { v, at: p.game.start * 1000 } : b; }, { v: -1, at: 0 });
    if (best.at > since) n++;
  }
  return n;
}

export function TalentButton({ onClick, open }: { onClick: () => void; open: boolean }) {
  const t = useTranslations('v4');
  return (
    <button type="button" onClick={onClick} aria-expanded={open} aria-label={t('talents.open')} title={t('talents.open')} aria-keyshortcuts="N"
      className="hud-press hud-talent grid place-items-center w-11 h-11 rounded-full">
      <svg viewBox="0 0 24 24" aria-hidden className="w-6 h-6" fill="none" stroke="#e7c35a" strokeWidth="1.6"><path d="M12 21V3M12 7 7 4M12 7l5-3M12 12l-6-3M12 12l6-3M12 17l-6-3M12 17l6-3" /></svg>
    </button>
  );
}
