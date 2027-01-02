'use client';

// The account at the bottom of the rail and at the top of the phone's sheet (NAVIGATION.md sections 2
// and 7): the sign-in icon for a guest, the avatar with the count of new notifications for a signed-in
// visitor. The rail opens its menu beside it, the phone a sheet; what is in them is one
// (AccountMenus.tsx). The inbox is polled once for the whole frame (/api/inbox).

import { LogIn } from 'lucide-react';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import React, { useContext, useEffect, useId, useRef, useState } from 'react';
import { useInbox } from '@/features/accounts';
import { useAuth } from '@/context/AuthContext';
import { AccountContent, Avatar, Count, InboxContext } from './AccountMenus';
import { closeLayers } from './layers';
import { PhoneSheet } from './PhoneSheet';

const loadPopover = () => import('./AccountPopover').then((m) => m.AccountPopover);
const AccountPopover = dynamic(loadPopover, { ssr: false });

/** Polls the inbox once for the whole frame. */
export function AccountProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return <InboxContext.Provider value={useInbox(user)}>{children}</InboxContext.Provider>;
}

/** How many notifications are new; none for a guest. */
export function useUnread(): number {
  const { user } = useAuth();
  const inbox = useContext(InboxContext);
  return user ? inbox?.unread ?? 0 : 0;
}

/** What a screen reader hears of the account's button. */
function useLabel(): string {
  const t = useTranslations('site');
  const { user } = useAuth();
  const unread = useUnread();
  if (!user) return t('account.signIn');
  return unread ? `${t('account.menu')}: ${t('account.unread', { n: unread })}` : t('account.menu');
}

/** The rail's: its slot is the same before the visitor is known. */
export function AccountItem() {
  const t = useTranslations('site');
  const { user, loading, prepareSignIn } = useAuth();
  const label = useLabel();
  const unread = useUnread();
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  /** Null until it is opened for the first time, when what opens is mounted to stay. */
  const [open, setOpen] = useState<boolean | null>(null);
  // For a guest also Google's window: Safari opens it only from the click itself, so nothing may be left to load by then.
  const warm = () => { void loadPopover(); if (!user) prepareSignIn(); };
  if (loading) return <span aria-hidden className="site-row site-account" data-rail-row="account"><span className="site-slot" data-rail-icon="account" /></span>;
  return (
    <>
      <button ref={button} type="button" aria-label={label} aria-haspopup="dialog" aria-expanded={!!open} aria-controls={id} data-state={open ? 'open' : 'closed'}
        onPointerEnter={warm} onFocus={warm} onClick={() => setOpen(!open)} className="site-row site-account" data-rail-row="account">
        <span className="site-slot" data-rail-icon="account">
          {user ? <span className="site-glyph site-ring-avatar"><Avatar /><Count n={unread} /></span>
            : <span className="site-glyph site-ring"><LogIn className="h-5 w-5" aria-hidden /></span>}
        </span>
        {!user && <b className="site-word" aria-hidden>{t('account.signIn')}</b>}
      </button>
      {open !== null && <AccountPopover button={button} id={id} open={open} onOpen={setOpen} />}
    </>
  );
}

/** The phone's, in the head of the sheet of places: a target that opens `AccountSheet` over it. */
export function PhoneAccount({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  const { user, loading, prepareSignIn } = useAuth();
  const label = useLabel();
  const unread = useUnread();
  // Google's window again: no finger hovers, so it is got ready as the sheet this stands in opens.
  const guest = !user && !loading;
  useEffect(() => { if (guest) prepareSignIn(); }, [guest, prepareSignIn]);
  if (loading) return <span aria-hidden className="site-sheet-account" />;
  return (
    <button type="button" aria-label={label} aria-haspopup="dialog" aria-expanded={open} onClick={onOpen} className="site-sheet-account">
      {user ? <span className="site-ring-avatar"><Avatar /><Count n={unread} /></span> : <LogIn aria-hidden />}
    </button>
  );
}

/** The account on a phone, over the sheet of places. */
export function AccountSheet({ onClose }: { onClose: () => void }) {
  const { loading } = useAuth();
  const label = useLabel();
  if (loading) return null;
  // Signing in or out, or a page of the account, closes the sheet under it too.
  return <PhoneSheet label={label} onClose={onClose}><AccountContent phone close={closeLayers} /></PhoneSheet>;
}
