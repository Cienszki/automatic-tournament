'use client';

// What the account opens with, in the rail's menu and in the phone's sheet (NAVIGATION.md section 2,
// FEATURES rows 13 to 17). A guest gets both ways to sign in: Discord (unless the site turned Discord
// sign-in off) and Google. A signed-in visitor gets Konto, Powiadomienia (the old bell's own panel:
// list, mute with "Cofnij", Discord settings), Steam, Panel organizatora, Kącik castera, Prywatność
// and Wyloguj.

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ChevronLeft, ExternalLink, Mic, Settings2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { DiscordMark, GoogleMark } from '@/components/auth/BrandMarks';
import { loadInboxPanel, type InboxState } from '@/features/accounts';
import { useAuth } from '@/context/AuthContext';
import { useFrame } from './frame-context';

const InboxPanel = dynamic(loadInboxPanel, { ssr: false });

export const InboxContext = createContext<InboxState | null>(null);

export const Count = ({ n }: { n: number }) => (n > 0 ? <span className="site-count">{n > 9 ? '9+' : n}</span> : null);

function SignInMenu({ close, phone }: { close: () => void; phone: boolean }) {
  const t = useTranslations('site');
  const { signInWithDiscord, signInGoogleDirect, discordLogin, prepareSignIn } = useAuth();
  const { href } = useFrame();
  useEffect(prepareSignIn, [prepareSignIn]);
  return (
    <div className="site-menu-pad">
      {!phone && <p className="site-menu-note">{t('account.signInWith')}</p>}
      {discordLogin !== false && (
        <button type="button" className="site-brand site-brand-discord" onClick={() => { close(); void signInWithDiscord(); }}>
          <DiscordMark size={20} />{t(phone ? 'phone.discord' : 'account.discord')}
        </button>
      )}
      <button type="button" className="site-brand site-brand-google" onClick={() => { close(); void signInGoogleDirect(); }}>
        <GoogleMark size={18} />{t(phone ? 'phone.google' : 'account.google')}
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
  // One click away from here.
  useEffect(() => { void loadInboxPanel(); }, []);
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

export function Avatar() {
  const { user } = useAuth();
  const initial = (user?.displayName ?? user?.email ?? '?').trim().charAt(0).toUpperCase();
  return user?.photoURL
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={user.photoURL} alt="" width={32} height={32} referrerPolicy="no-referrer" className="site-avatar" />
    : <span aria-hidden className="site-avatar site-avatar-letter">{initial}</span>;
}

/** The guest's or the signed-in visitor's part, with the notifications in their place once opened. */
export function AccountContent({ close, phone = false, onView }: { close: () => void; phone?: boolean; onView?: (view: 'menu' | 'inbox') => void }) {
  const t = useTranslations('site');
  const { user } = useAuth();
  const { go } = useFrame();
  const inbox = useContext(InboxContext);
  const [view, setView] = useState<'menu' | 'inbox'>('menu');
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const show = (next: 'menu' | 'inbox') => { setView(next); onView?.(next); };
  if (!user) return <SignInMenu close={close} phone={phone} />;
  if (view === 'menu' || !inbox) return <AccountMenu close={close} openInbox={() => { setFresh(inbox?.opened() ?? new Set()); show('inbox'); }} />;
  return (
    <>
      <button type="button" onClick={() => show('menu')} className="site-menu-back"><ChevronLeft className="h-4 w-4" aria-hidden />{t('account.back')}</button>
      <InboxPanel inbox={inbox} fresh={fresh} onClose={close} go={phone ? go : undefined} />
    </>
  );
}
