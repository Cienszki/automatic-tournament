'use client';

// The camera: what the screen looks at, framed as in a viewfinder. A team or a player being followed
// stands beside it, with a way to let go.

import { Bell, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { useNotifications, usePersona, useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { sectionOf, type Place } from '../../_shared/places';
import { PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { t as shared } from '../../_shared/text';

export interface Shot { id: string; label: string; to: Place; key: string }

export function useShots(): Shot[] {
  const t = useTranslations('v7');
  const { has } = useSeason();
  return [
    { id: 'start', label: t('camera.start'), to: { kind: 'start' }, key: 'g' },
    { id: 'tables', label: t('camera.tables'), to: { kind: 'tables' }, key: 't' },
    { id: 'schedule', label: t('camera.schedule'), to: { kind: 'schedule' }, key: 'm' },
    { id: 'teams', label: t('camera.teams'), to: { kind: 'teams' }, key: 'd' },
    { id: 'stats', label: t('camera.stats'), to: { kind: 'stats' }, key: 's' },
    ...(has.lan || has.bracket ? [{ id: 'bracket', label: has.lan ? shared('places.lan') : t('camera.bracket'), to: (has.lan ? { kind: 'lan' } : { kind: 'bracket' }) as Place, key: 'b' }] : []),
    ...(has.cards ? [{ id: 'cards', label: t('camera.cards'), to: { kind: 'cards' } as Place, key: 'k' }] : []),
    ...(has.pickem ? [{ id: 'pickem', label: t('camera.pickem'), to: { kind: 'pickem' } as Place, key: 'p' }] : []),
    ...(has.fantasy ? [{ id: 'fantasy', label: t('camera.fantasy'), to: { kind: 'fantasy' } as Place, key: 'f' }] : []),
  ];
}

function current(place: Place): string {
  if (place.kind === 'lan' || place.kind === 'bracket') return 'bracket';
  if (place.kind === 'swiss') return 'tables';
  const s = sectionOf(place);
  return s === 'start' ? 'start' : s;
}

export function Camera({ className, follow }: { className?: string; follow: { name: string; logo: React.ReactNode; letGo: Place } | null }) {
  const t = useTranslations('v7');
  const nav = useNav();
  const season = useSeason();
  const shots = useShots();
  const persona = usePersona();
  const [more, setMore] = useState(false);
  const here = current(nav.place);
  const extra: { to: Place; label: string }[] = [
    { to: { kind: 'rules' }, label: shared('places.rules') },
    ...(season.has.prizes ? [{ to: { kind: 'prizes' } as Place, label: shared('places.prizes') }] : []),
    { to: { kind: 'privacy' }, label: shared('places.privacy') },
    { to: { kind: 'prep' }, label: shared('places.prep') },
    { to: { kind: 'stats-advanced' }, label: shared('places.statsAdvanced') },
    ...(season.has.otherEditions ? [{ to: { kind: 'editions' } as Place, label: shared('places.editions') }] : []),
  ];
  return (
    <nav aria-label={t('camera.title')} className={cn('flex items-center gap-1 min-w-0', className)}>
      {follow && (
        <span className="v7-follow flex items-center gap-2 pl-1.5 pr-1 h-8 mr-2 shrink-0 max-w-[220px]" title={t('camera.follow', { name: follow.name })}>
          {follow.logo}<span className="truncate text-[13px] font-semibold">{follow.name}</span>
          <PlaceLink to={follow.letGo} aria-label={t('camera.letGo')} className="grid place-items-center w-6 h-6 hover:bg-[var(--wash)]"><X className="w-3.5 h-3.5" aria-hidden /></PlaceLink>
        </span>
      )}
      {season.registrationOpen && !persona.team && (
        <PlaceLink to={{ kind: 'account', tab: 'register' }} className="v7-register shrink-0 px-3 h-8 grid place-items-center text-[14px] font-bold whitespace-nowrap mr-1">{t('register')}</PlaceLink>
      )}
      {shots.map((s) => (
        <PlaceLink key={s.id} to={s.to} aria-keyshortcuts={s.key.toUpperCase()} className={cn('v7-shot shrink-0 px-2.5 h-8 grid place-items-center text-[14px] whitespace-nowrap', here === s.id && 'v7-shot-on')}>{s.label}</PlaceLink>
      ))}
      <span className="relative shrink-0">
        <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className={cn('v7-shot px-2.5 h-8 text-[14px]', ['rules', 'prizes', 'privacy', 'editions'].includes(here) && 'v7-shot-on')}>{t('camera.more')}</button>
        {more && (
          <ul className="v7-peek absolute bottom-full mb-2 left-0 z-[5] w-[220px] py-1" onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setMore(false); } }}>
            {extra.map((x) => <li key={x.label}><PlaceLink to={x.to} onClick={() => setMore(false)} className="block px-3 py-2 text-[14px] hover:bg-[var(--wash)]">{x.label}</PlaceLink></li>)}
          </ul>
        )}
      </span>
    </nav>
  );
}

export function You({ mineOn, onMine, compact }: { mineOn: boolean; onMine: () => void; compact?: boolean }) {
  const t = useTranslations('v7');
  const persona = usePersona();
  const unread = useNotifications().filter((n) => n.unread).length;
  if (persona.key === 'guest') return <PlaceLink to={{ kind: 'signin' }} className="v7-shot px-2.5 h-8 grid place-items-center text-[14px] font-semibold whitespace-nowrap">{t('you.signIn')}</PlaceLink>;
  return (
    <span className="flex items-center gap-1">
      {persona.team && <button type="button" aria-pressed={mineOn} onClick={onMine} className={cn('v7-shot flex items-center gap-1.5 px-2 h-8 text-[13px] whitespace-nowrap', mineOn && 'v7-shot-on')}><TeamCrest team={persona.team} size={18} />{compact ? <span className="sr-only">{t('you.mine')}</span> : t('you.mine')}</button>}
      <PlaceLink to={{ kind: 'notifications' }} aria-label={shared('places.notifications')} className="relative grid place-items-center w-8 h-8 hover:bg-[var(--wash)]"><Bell className="w-4 h-4" aria-hidden />{unread > 0 && <span className="absolute top-0.5 right-0.5 min-w-[15px] h-[15px] px-1 rounded-full grid place-items-center text-[10px] font-bold text-white" style={{ background: 'var(--accent)' }}>{unread}</span>}</PlaceLink>
      <PlaceLink to={{ kind: 'account', tab: 'profile' }} title={persona.name ?? ''} className="grid place-items-center w-8 h-8"><PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={24} /></PlaceLink>
      {persona.isCaster && <PlaceLink to={{ kind: 'caster' }} className="v7-shot px-2 h-8 grid place-items-center text-[13px] whitespace-nowrap">{shared('places.caster')}</PlaceLink>}
      {persona.isOrganizer && <PlaceLink to={{ kind: 'admin' }} className="v7-shot px-2 h-8 grid place-items-center text-[13px] whitespace-nowrap">{shared('places.admin')}</PlaceLink>}
    </span>
  );
}

/** On match day the live match, one action from wherever the camera is. */
export function LivePill({ compact }: { compact?: boolean }) {
  const t = useTranslations('v7');
  const season = useSeason();
  const { place } = useNav();
  const m = season.liveMatch;
  if (!m || (place.kind === 'match' && season.match(place.id)?.id === m.id)) return null;
  const a = season.team(m.a);
  const b = season.team(m.b);
  const tag = (x: typeof a) => (x?.tag || x?.name.slice(0, 3) || '?').slice(0, 4).toUpperCase();
  return (
    <PlaceLink to={m.place} aria-label={t('liveMatch')} className="v7-livepill shrink-0 flex items-center gap-1.5 h-8 px-2 text-[13px] font-bold whitespace-nowrap">
      <span aria-hidden className="nav-live-dot w-2 h-2 rounded-full" style={{ background: 'var(--live)' }} />
      <TeamCrest team={a} size={18} />{!compact && <span>{tag(a)}</span>}
      <span className="tabular-nums">{m.scoreA}:{m.scoreB}</span>
      {!compact && <span>{tag(b)}</span>}<TeamCrest team={b} size={18} />
    </PlaceLink>
  );
}
