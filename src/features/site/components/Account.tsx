'use client';

// The account at the bottom of the rail and at the top of the phone's sheet (NAVIGATION.md sections 2
// and 7): the sign-in icon for a guest, the avatar with the count of new notifications for a signed-in
// visitor. The rail opens its menu beside it, the phone a sheet; what is in them is one
// (AccountMenus.tsx). The inbox is polled once for the whole frame (/api/inbox).

import { LogIn } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useContext, useState } from 'react';
import { useInbox } from '@/features/accounts';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useAuth } from '@/context/AuthContext';
import { AccountContent, Avatar, Count, InboxContext } from './AccountMenus';
import { useFrame } from './frame-context';
import { closeLayers } from './layers';
import { PhoneSheet } from './PhoneSheet';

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
  const { user, loading } = useAuth();
  const { data } = useFrame();
  const label = useLabel();
  const unread = useUnread();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'menu' | 'inbox'>('menu');
  const onOpen = (o: boolean) => { setOpen(o); if (!o) setView('menu'); };
  if (loading) return <span aria-hidden className="site-row site-account" data-rail-row="account"><span className="site-slot" data-rail-icon="account" /></span>;
  return (
    <Popover open={open} onOpenChange={onOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={label} className="site-row site-account" data-rail-row="account">
          <span className="site-slot" data-rail-icon="account">
            {user ? <span className="site-glyph site-ring-avatar"><Avatar /><Count n={unread} /></span>
              : <span className="site-glyph site-ring"><LogIn className="h-5 w-5" aria-hidden /></span>}
          </span>
          {!user && <b className="site-word" aria-hidden>{t('account.signIn')}</b>}
        </button>
      </PopoverTrigger>
      <PopoverContent side="right" align="end" sideOffset={10} data-light={data.light ? '' : undefined}
        className={`site-pop ${view === 'inbox' ? 'w-[400px]' : 'w-[300px]'} max-w-[calc(100vw-16px)] p-0 overflow-hidden`}>
        <AccountContent close={() => onOpen(false)} onView={setView} />
      </PopoverContent>
    </Popover>
  );
}

/** The phone's, in the head of the sheet of places: a target that opens `AccountSheet` over it. */
export function PhoneAccount({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  const { user, loading } = useAuth();
  const label = useLabel();
  const unread = useUnread();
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
