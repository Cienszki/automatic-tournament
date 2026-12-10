'use client';

// What stands at the right of the masthead and of every running head: the bell, you, and the
// contents ("Spis"), which lies under everything and comes up from below.

import { Bell } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { createContext, useContext } from 'react';
import { cn } from '@/lib/utils';
import { useNotifications, useNow, usePersona, useSeason } from '../../_shared/context';
import { t as shared } from '../../_shared/text';
import { PlaceLink } from '../../_shared/nav';
import { PlayerAvatar } from '../../_shared/pieces/basics';

export const SpisContext = createContext<{ open: boolean; setOpen: (open: boolean) => void }>({ open: false, setOpen: () => {} });
export const useSpis = () => useContext(SpisContext);

/** Three short rules, as a column of type: the contents. */
export function SpisMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 18 14" aria-hidden className={cn('w-[18px] h-[14px]', className)}>
      <path d="M0 1h18M0 7h12M0 13h15" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function SpisButton({ className }: { className?: string }) {
  const t = useTranslations('v1');
  const { open, setOpen } = useSpis();
  return (
    <button type="button" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}
      className={cn('v1-focus inline-flex items-center gap-2.5 h-10 pl-3 pr-4 font-logik-extended-bold text-[15px] transition-transform active:scale-95', className)}
      style={{ color: 'var(--ink-heading)', borderLeft: '1px solid var(--line-strong)' }}>
      <SpisMark />{t('contents')}
    </button>
  );
}

export function You({ className }: { className?: string }) {
  const t = useTranslations('v1');
  const persona = usePersona();
  const unread = useNotifications().filter((n) => n.unread).length;
  if (persona.key === 'guest') {
    return <PlaceLink to={{ kind: 'signin' }} className={cn('v1-focus inline-flex items-center h-10 px-2 text-[14px] font-semibold hover:underline underline-offset-4', className)} style={{ color: 'var(--ink)' }}>{t('signIn')}</PlaceLink>;
  }
  return (
    <span className={cn('inline-flex items-center gap-1', className)}>
      <PlaceLink to={{ kind: 'notifications' }} aria-label={t('bell', { n: unread })} title={t('bell', { n: unread })} className="v1-focus relative grid place-items-center w-10 h-10" style={{ color: 'var(--ink)' }}>
        <Bell className="w-[19px] h-[19px]" aria-hidden />
        {unread > 0 && <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full grid place-items-center text-[10px] font-bold tabular-nums text-white" style={{ background: 'var(--accent)' }}>{unread}</span>}
      </PlaceLink>
      <PlaceLink to={{ kind: 'account', tab: 'profile' }} className="v1-focus inline-flex items-center gap-2 h-10 px-1.5 max-w-[200px]" style={{ color: 'var(--ink)' }}>
        <PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={28} />
        <span className="hidden xl:block truncate text-[14px] font-semibold">{persona.name}</span>
      </PlaceLink>
    </span>
  );
}

/** While registration is open and you have no team: the way to sign up, from every page, with the time left. */
export function RegisterLink({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const t = useTranslations('v1');
  const season = useSeason();
  const persona = usePersona();
  const now = useNow(60_000);
  if (!season.registrationOpen || persona.team) return null;
  const ms = season.registration.closes - now;
  const left = ms > 36 * 3600_000 ? shared('common.days', { n: Math.round(ms / 86400_000) }) : shared('common.hours', { n: Math.max(1, Math.round(ms / 3600_000)) });
  return <PlaceLink to={{ kind: 'account', tab: 'register' }} className={cn('v1-focus inline-flex items-center h-9 px-3 font-logik-extended-bold text-[14px] text-white whitespace-nowrap transition-transform active:scale-95', className)} style={{ background: 'var(--accent)', ...style }}>{t('register', { left })}</PlaceLink>;
}
