'use client';

// The pieces of the pick screen: the grid of crests, the two sides, the suggested pair, the mark's
// sheet, and the flight of a picked crest.

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { useTournament } from '@/context/TournamentContext';
import { cn } from '@/lib/utils';
import { useNotifications, usePersona, useSeason } from '../../_shared/context';
import { PlaceLink, type GoOptions } from '../../_shared/nav';
import { FitText, LiveDot, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { DiscordIcon, SocialLinks, Sponsors } from '../../_shared/pieces/links';
import { Countdown, useLiveGame } from '../../_shared/pieces/matches';
import type { Place } from '../../_shared/places';
import type { SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import type { Player, Team } from '../../_shared/season/world';
import { t } from '../../_shared/text';

export interface Target { to: Place; query?: GoOptions['query'] }

/** The picked crest flies from the grid to its side, and back on undo (same key, see data-w). */
export class Flight extends React.Component<{ token: string; reduced: boolean; children: React.ReactNode }> {
  private root = React.createRef<HTMLDivElement>();
  getSnapshotBeforeUpdate(prev: { token: string }): Map<string, DOMRect> | null {
    if (prev.token === this.props.token || !this.root.current) return null;
    const out = new Map<string, DOMRect>();
    this.root.current.querySelectorAll<HTMLElement>('[data-w][data-on]').forEach((el) => out.set(el.dataset.w!, el.getBoundingClientRect()));
    return out;
  }
  componentDidUpdate(_: unknown, __: unknown, before: Map<string, DOMRect> | null): void {
    if (!before || !this.root.current || this.props.reduced) return;
    this.root.current.querySelectorAll<HTMLElement>('[data-w][data-on]').forEach((el) => {
      const from = before.get(el.dataset.w!);
      if (!from || !from.width) return;
      const r = el.getBoundingClientRect();
      if (!r.width || (Math.abs(r.left - from.left) < 2 && Math.abs(r.top - from.top) < 2)) return;
      el.getAnimations().forEach((a) => a.cancel());
      el.animate([{ transform: `translate(${from.left - r.left}px, ${from.top - r.top}px) scale(${from.width / r.width})`, zIndex: 50 }, { transform: 'none', zIndex: 50 }], { duration: 460, easing: 'cubic-bezier(.2,.85,.25,1)' });
    });
  }
  render() { return <div ref={this.root} className="contents">{this.props.children}</div>; }
}

export interface GroupOf { key: string; name: string; teams: Team[] }

export function Grid({ groups, taken, rival, target, size, cols, perRow }: { groups: GroupOf[]; taken: string[]; rival: string | null; target: (x: Team) => Target; size: number; cols?: number; perRow?: number }) {
  const season = useSeason();
  return (
    <div className="grid gap-x-6 gap-y-4" style={{ gridTemplateColumns: `repeat(${Math.min(groups.length, cols ?? groups.length)}, minmax(0, auto))`, justifyContent: 'center' }}>
      {groups.map((g) => (
        <section key={g.key} className="min-w-0">
          {g.name && <h2 className="mb-2 text-[12px] font-bold uppercase tracking-[0.18em] text-center" style={{ color: 'var(--ink-muted)' }}>{g.name}</h2>}
          <ul className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${groups.length > 1 ? Math.min(4, Math.ceil(Math.sqrt(g.teams.length))) : perRow ?? Math.max(4, Math.min(8, Math.ceil(g.teams.length / 2)))}, ${size}px)` }}>
            {g.teams.map((x) => {
              const on = taken.includes(x.id);
              const rank = season.drawn ? season.rankOf(x.id) : 999;
              const cell = (
                <>
                  <span className="relative grid place-items-center" style={{ width: size, height: size * 0.72 }}>
                    <span data-w={`t:${x.id}`} data-on={on ? undefined : ''} className="inline-block"><TeamCrest team={x} size={Math.round(size * 0.62)} /></span>
                    {rank < 999 && <span className="absolute left-1 top-0.5 text-[10px] font-bold tabular-nums" style={{ color: 'var(--ink-muted)' }}>{rank}</span>}
                  </span>
                  <span className="block w-full px-1 text-center text-[11px] leading-tight font-semibold line-clamp-2 [overflow-wrap:anywhere]" style={{ color: 'var(--ink)' }}>{x.name}</span>
                </>
              );
              if (on) return <li key={x.id} className="dr-cell opacity-25 grayscale pb-1" aria-hidden>{cell}</li>;
              const { to, query } = target(x);
              return (
                <li key={x.id}>
                  <PlaceLink to={to} query={query} title={x.name} className={cn('dr-cell block pb-1 outline-none', rival === x.id && 'dr-rival')}>{cell}</PlaceLink>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function SideStats({ team }: { team: Team }) {
  const season = useSeason();
  const tt = useTranslations('v8');
  const r = season.recordOfTeam(team.id);
  const rank = season.drawn ? season.rankOf(team.id) : 999;
  return (
    <p className="text-[13px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
      {[rank < 999 ? tt('place', { n: rank }) : null, r.w + r.l + r.d > 0 ? tt('record', { w: r.w, l: r.l }) : null].filter(Boolean).join(' · ')}
    </p>
  );
}

export interface SideProps {
  side: 'a' | 'b';
  team: Team | null;
  player: Player | null;
  wide: boolean;
  ghost?: boolean;
  undo: Target | null;
  open: Target | null;
  playerTarget: (p: Player) => Target;
  onEmpty: () => void;
  /** The players list (not when the lens shows both line-ups). */
  players?: boolean;
}

/** One side of the draft: the picked team with its players, or the empty slot. */
export function Side({ side, team, player, wide, ghost, undo, open, playerTarget, onEmpty, players = true }: SideProps) {
  const tt = useTranslations('v8');
  if (!team) {
    return (
      <button type="button" onClick={onEmpty} aria-label={tt(side === 'a' ? 'pickA' : 'pickB')} className="dr-slot group h-full w-full grid place-items-center outline-none">
        <span className="dr-empty grid place-items-center" style={{ width: wide ? 132 : 44, height: wide ? 132 : 44 }}>
          <span className="text-[28px] leading-none transition-transform group-hover:scale-125" style={{ color: 'var(--ink-muted)' }}>+</span>
        </span>
      </button>
    );
  }
  if (!wide) {
    return (
      <div className="h-full flex flex-col items-center gap-3 pt-4 min-w-0">
        {open ? <PlaceLink to={open.to} query={open.query} aria-label={team.name}><span data-w={`t:${team.id}`} data-on="" className="inline-block"><TeamCrest team={team} size={44} /></span></PlaceLink> : <span data-w={`t:${team.id}`} data-on="" className="inline-block"><TeamCrest team={team} size={44} /></span>}
        <span className="dr-vertical font-logik-extended-bold uppercase text-[13px] tracking-wide" style={{ color: 'var(--ink-title)' }}>{team.name}</span>
        {undo && <PlaceLink to={undo.to} query={undo.query} aria-label={tt('undo', { name: team.name })} className="w-9 h-9 grid place-items-center rounded-full hover:bg-[var(--wash)]" style={{ color: 'var(--ink-muted)' }}><X className="w-4 h-4" aria-hidden /></PlaceLink>}
      </div>
    );
  }
  return (
    <div className={cn('h-full min-h-0 flex flex-col pt-5 px-4', side === 'b' && 'items-end text-right')}>
      <div className={cn('w-full flex items-start gap-2', side === 'b' && 'flex-row-reverse')}>
        <span className="text-[11px] font-bold uppercase tracking-[0.18em] flex-1 pt-1" style={{ color: ghost ? 'var(--mark)' : 'var(--ink-muted)' }}>{ghost ? tt('yours') : ''}</span>
        {undo && <PlaceLink to={undo.to} query={undo.query} aria-label={tt('undo', { name: team.name })} title={tt('undo', { name: team.name })} className="w-9 h-9 grid place-items-center rounded-full hover:bg-[var(--wash)]" style={{ color: 'var(--ink-muted)' }}><X className="w-4 h-4" aria-hidden /></PlaceLink>}
      </div>
      <PlaceLink to={open?.to ?? team.place} query={open?.query} className={cn('dr-picked block w-full outline-none', ghost && 'dr-ghost')}>
        <span className={cn('flex', side === 'b' ? 'justify-end' : 'justify-start')}><span data-w={`t:${team.id}`} data-on="" className="inline-block"><TeamCrest team={team} size={112} className="drop-shadow-[0_8px_24px_rgba(0,0,0,.45)]" /></span></span>
        <FitText text={team.name} max={24} min={13} lines={2} className="mt-3 font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)', textAlign: side === 'b' ? 'right' : 'left' }} />
      </PlaceLink>
      <SideStats team={team} />
      {players && <ul className="mt-4 w-full min-h-0 overflow-y-auto nav-scroll" style={{ borderTop: '1px solid var(--line)' }}>
        {team.players.filter((p) => !p.substitute).map((p) => {
          const { to, query } = playerTarget(p);
          const on = player?.id === p.id;
          return (
            <li key={p.id} style={{ borderBottom: '1px solid var(--line)' }}>
              <PlaceLink to={to} query={query} className={cn('flex items-center gap-2.5 py-2 min-w-0 hover:bg-[var(--wash)]', side === 'b' && 'flex-row-reverse')} style={on ? { background: 'var(--accent-wash)', boxShadow: `inset ${side === 'b' ? '-' : ''}3px 0 0 var(--accent)` } : undefined}>
                <PlayerAvatar player={p} size={30} />
                <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{p.name}</span><span className="block truncate text-[11px]" style={{ color: 'var(--ink-muted)' }}>{p.role}</span></span>
              </PlaceLink>
            </li>
          );
        })}
      </ul>}
    </div>
  );
}

/** The live match or the next one: one click picks both. */
export function Suggested({ m, size = 'big' }: { m: SeasonMatch; size?: 'big' | 'small' }) {
  const season = useSeason();
  const game = useLiveGame(m);
  const tt = useTranslations('v8');
  const a = season.team(m.a);
  const b = season.team(m.b);
  const w = m.at ? words(m.at, season.zone) : null;
  const crest = size === 'big' ? 40 : 28;
  return (
    <PlaceLink to={m.place} title={`${a?.name ?? ''} – ${b?.name ?? ''}`} className="dr-suggest group inline-flex items-center gap-2 sm:gap-4 max-w-full px-2 sm:px-3 py-2 outline-none">
      {size === 'big' && <span className="min-w-0 w-[clamp(84px,14vw,240px)]"><FitText text={a?.name ?? ''} max={16} min={9} lines={2} className="font-logik-extended-bold uppercase text-right" style={{ color: 'var(--ink-title)' }} /></span>}
      <TeamCrest team={a} size={crest} />
      <span className="flex flex-col items-center shrink-0">
        {m.status === 'live' ? <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--live)' }}><LiveDot />{tt('live')}</span> : <span className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--mark)' }}>{tt('next')}</span>}
        <span className="font-logik-extended-bold tabular-nums text-[20px] leading-none mt-1" style={{ color: 'var(--ink-heading)' }}>{m.status === 'live' ? `${m.scoreA ?? 0}:${m.scoreB ?? 0}` : w?.time}</span>
        <span className="text-[11px] tabular-nums mt-0.5" style={{ color: 'var(--ink-muted)' }}>{m.status === 'live' ? (game ? t('match.game', { n: game.number }) : '') : w ? `${w.weekday} ${w.date}` : ''}</span>
      </span>
      <TeamCrest team={b} size={crest} />
      {size === 'big' && <span className="min-w-0 w-[clamp(84px,14vw,240px)]"><FitText text={b?.name ?? ''} max={16} min={9} lines={2} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} /></span>}
    </PlaceLink>
  );
}

/** Before the season: the register call, beside the countdown. */
export function RegisterCall() {
  const season = useSeason();
  const persona = usePersona();
  const tt = useTranslations('v8');
  if (!season.registrationOpen || persona.team) return null;
  return (
    <PlaceLink to={{ kind: 'account', tab: 'register' }} className="inline-flex items-center gap-2 text-[14px] font-semibold hover:underline underline-offset-4" style={{ color: 'var(--mark)' }}>
      <span className="font-logik-extended-bold uppercase tracking-wide">{tt('registration')}</span><Countdown to={season.registration.closes} className="tabular-nums" />
    </PlaceLink>
  );
}

/** The tournament's own things, from the mark at the bottom. */
export function MarkSheet({ open, close }: { open: boolean; close: () => void }) {
  const season = useSeason();
  const persona = usePersona();
  const { tournament } = useTournament();
  const unread = useNotifications().filter((n) => n.unread).length;
  const items: { to: Place; label: string; strong?: boolean; badge?: number }[] = [
    persona.key === 'guest' ? { to: { kind: 'signin' }, label: t('places.signin'), strong: true } : { to: { kind: 'account', tab: 'profile' }, label: persona.name ?? t('places.account'), strong: true },
    ...(persona.key !== 'guest' ? [{ to: { kind: 'notifications' } as Place, label: t('places.notifications'), badge: unread }] : []),
    ...(persona.isOrganizer ? [{ to: { kind: 'admin' } as Place, label: t('places.admin'), strong: true }] : []),
    ...(persona.isCaster ? [{ to: { kind: 'caster' } as Place, label: t('places.caster'), strong: true }] : []),
    { to: { kind: 'rules' }, label: t('places.rules') },
    ...(season.has.prizes ? [{ to: { kind: 'prizes' } as Place, label: t('places.prizes') }] : []),
    { to: { kind: 'privacy' }, label: t('places.privacy') },
    ...(season.has.otherEditions ? [{ to: { kind: 'editions' } as Place, label: t('places.editions') }] : []),
  ];
  return (
    <div className="dr-sheet absolute inset-x-0 bottom-full z-20 px-4 pt-4 pb-3" data-open={open} role="dialog" aria-label={season.world.bundle.config.name}
      style={{ background: 'color-mix(in srgb, var(--surface) 96%, transparent)', borderTop: '1px solid var(--line-strong)' }}>
      <ul className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1">
        {items.map((x) => (
          <li key={x.label}>
            <PlaceLink to={x.to} onClick={close} className="dr-lens inline-flex items-center gap-2 px-3 py-2.5 font-logik-extended-bold uppercase tracking-[0.08em] whitespace-nowrap outline-none" style={x.strong ? { color: 'var(--ink-heading)' } : undefined}>
              {x.strong && persona.key !== 'guest' && x.to.kind === 'account' && <PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={22} />}
              {x.label}
              {!!x.badge && <span className="min-w-5 h-5 px-1.5 rounded-full grid place-items-center text-[11px] font-bold text-white" style={{ background: 'var(--live)' }}>{x.badge}</span>}
            </PlaceLink>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
        {tournament?.discordUrl && <a href={tournament.discordUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 py-2 text-[14px] font-semibold"><DiscordIcon width={18} height={18} style={{ color: '#5865F2' }} />Discord</a>}
        <SocialLinks size={18} className="gap-0" />
        <Sponsors height={28} />
      </div>
    </div>
  );
}
