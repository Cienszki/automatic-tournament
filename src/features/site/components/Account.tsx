'use client';

// The account item at the bottom of the rail and in the phone's top bar (NAVIGATION.md section 2,
// FEATURES rows 13 to 17). A guest gets the sign-in icon: Discord (unless the site turned Discord
// sign-in off) and Google. A signed-in visitor gets the avatar with the count of new notifications
// on it, and the menu: Konto, Powiadomienia (the old bell's own panel: list, mute with "Cofnij",
// Discord settings), Steam, Panel organizatora, Kącik castera, Prywatność, Wyloguj. The inbox is
// polled once for both places the item stands in (the account's `useInbox`, from /api/inbox).

import Link from 'next/link';
import { ChevronLeft, ExternalLink, LogIn, Mic, Settings2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { createContext, useContext, useState } from 'react';
import { DiscordMark, GoogleMark } from '@/components/auth/BrandMarks';
import { InboxPanel, useInbox, type InboxState } from '@/features/accounts';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useAuth } from '@/context/AuthContext';
import { useFrame } from './frame-context';

const InboxContext = createContext<InboxState | null>(null);

/** Polls the inbox once for the whole frame. */
export function AccountProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return <InboxContext.Provider value={useInbox(user)}>{children}</InboxContext.Provider>;
}

type Placement = 'rail' | 'phone';

const Count = ({ n }: { n: number }) => (n > 0 ? <span className="site-count">{n > 9 ? '9+' : n}</span> : null);

function SignInMenu({ close }: { close: () => void }) {
  const t = useTranslations('site');
  const { signInWithDiscord, signInGoogleDirect, discordLogin } = useAuth();
  const { href } = useFrame();
  return (
    <div className="site-menu-pad">
      <p className="site-menu-note">{t('account.signInWith')}</p>
      {discordLogin !== false && (
        <button type="button" className="site-brand site-brand-discord" onClick={() => { close(); void signInWithDiscord(); }}>
          <DiscordMark size={20} />{t('account.discord')}
        </button>
      )}
      <button type="button" className="site-brand site-brand-google" onClick={() => { close(); void signInGoogleDirect(); }}>
        <GoogleMark size={18} />{t('account.google')}
      </button>
      <Link href={href({ kind: 'privacy' })} prefetch={false} onClick={close} className="site-menu-quiet">{t('account.privacy')}</Link>
    </div>
  );
}

function AccountMenu({ close, openInbox }: { close: () => void; openInbox: () => void }) {
  const t = useTranslations('site');
  const { user, signOut, connectSteam } = useAuth();
  const { href, visitor } = useFrame();
  const inbox = useContext(InboxContext);
  const link = (to: Parameters<typeof href>[0], label: React.ReactNode) => (
    <Link href={href(to)} prefetch={false} onClick={close} className="site-menu-row">{label}</Link>
  );
  return (
    <div className="site-menu-list">
      <div className="site-menu-head">
        <Avatar />
        <span className="min-w-0">
          <b className="site-menu-name">{user?.displayName ?? user?.email}</b>
          {user?.displayName && user.email && <small className="site-menu-sub">{user.email}</small>}
        </span>
      </div>
      {link({ kind: 'account' }, <span className="flex-1">{t('account.profile')}</span>)}
      <button type="button" onClick={openInbox} className="site-menu-row">
        <span className="flex-1">{t('account.notifications')}</span>
        {!!inbox?.unread && <em className="site-menu-mark">{t('account.unread', { n: inbox.unread })}</em>}
      </button>
      {visitor.steamId ? (
        <a href={`https://steamcommunity.com/profiles/${visitor.steamId}`} target="_blank" rel="noopener noreferrer" onClick={close} className="site-menu-row">
          <span className="flex-1">{t('account.steam')}</span><ExternalLink className="h-3.5 w-3.5 opacity-60" aria-hidden />
        </a>
      ) : (
        <button type="button" onClick={() => { close(); void connectSteam(); }} className="site-menu-row"><span className="flex-1">{t('account.connectSteam')}</span></button>
      )}
      {visitor.staff && link({ kind: 'admin' }, <><Settings2 className="h-4 w-4 opacity-70" aria-hidden /><span className="flex-1">{t('account.admin')}</span></>)}
      {visitor.casterTools && link({ kind: 'caster' }, <><Mic className="h-4 w-4 opacity-70" aria-hidden /><span className="flex-1">{t('account.caster')}</span></>)}
      {link({ kind: 'privacy' }, <span className="flex-1">{t('account.privacy')}</span>)}
      <button type="button" onClick={() => { close(); void signOut(); }} className="site-menu-row site-menu-last">{t('account.signOut')}</button>
    </div>
  );
}

function Avatar() {
  const { user } = useAuth();
  const initial = (user?.displayName ?? user?.email ?? '?').trim().charAt(0).toUpperCase();
  return user?.photoURL
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={user.photoURL} alt="" width={32} height={32} referrerPolicy="no-referrer" className="site-avatar" />
    : <span aria-hidden className="site-avatar site-avatar-letter">{initial}</span>;
}

/** The sign-in icon or the avatar, with its menu. Its slot is the same before the visitor is known. */
export function AccountItem({ placement }: { placement: Placement }) {
  const t = useTranslations('site');
  const { user, loading } = useAuth();
  const { data } = useFrame();
  const inbox = useContext(InboxContext);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'menu' | 'inbox'>('menu');
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const onOpen = (o: boolean) => { setOpen(o); if (!o) { setView('menu'); setFresh(new Set()); } };
  const close = () => onOpen(false);
  const openInbox = () => { setView('inbox'); setFresh(inbox?.opened() ?? new Set()); };
  const unread = user ? inbox?.unread ?? 0 : 0;
  const label = !user ? t('account.signIn') : unread ? `${t('account.menu')}: ${t('account.unread', { n: unread })}` : t('account.menu');
  const row = placement === 'rail' ? 'site-row site-account' : 'site-topbtn';
  if (loading) return <span aria-hidden className={row} data-rail-row="account"><span className="site-slot" data-rail-icon="account" /></span>;
  return (
    <Popover open={open} onOpenChange={onOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={label} className={row} data-rail-row="account">
          <span className="site-slot" data-rail-icon="account">
            {user ? <span className="site-glyph site-ring-avatar"><Avatar /><Count n={unread} /></span>
              : <span className="site-glyph site-ring"><LogIn className="h-5 w-5" aria-hidden /></span>}
          </span>
          {placement === 'rail' && !user && <b className="site-word" aria-hidden>{t('account.signIn')}</b>}
        </button>
      </PopoverTrigger>
      <PopoverContent side={placement === 'rail' ? 'right' : 'bottom'} align="end" sideOffset={10} data-light={data.light ? '' : undefined}
        className={`site-pop ${view === 'inbox' ? 'w-[400px]' : 'w-[300px]'} max-w-[calc(100vw-16px)] p-0 overflow-hidden`}>
        {!user ? <SignInMenu close={close} />
          : view === 'menu' || !inbox ? <AccountMenu close={close} openInbox={openInbox} />
          : (
            <>
              <button type="button" onClick={() => setView('menu')} className="site-menu-back"><ChevronLeft className="h-4 w-4" aria-hidden />{t('account.back')}</button>
              <InboxPanel inbox={inbox} fresh={fresh} onClose={close} />
            </>
          )}
      </PopoverContent>
    </Popover>
  );
}
