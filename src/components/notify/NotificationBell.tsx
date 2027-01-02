'use client';

// The bell in the old navbar: the account's notifications. Opening it marks everything read (what
// was new stays highlighted until it closes). Its polling and its panel are the account's inbox
// (src/features/accounts, `useInbox` and its panel), which the new frame's account item uses too.

import dynamic from 'next/dynamic';
import React, { useState } from 'react';
import { Bell } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { NavLogin } from '@/components/auth/NavLogin';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { C } from '@/components/stats-lab/kit';
import { loadInboxPanel, useInbox } from '@/features/accounts';

const InboxPanel = dynamic(loadInboxPanel, { ssr: false });

export function NotificationBell({ color }: { color?: string }) {
  const { user, loading } = useAuth();
  const inbox = useInbox(user);
  const [open, setOpen] = useState(false);
  /** Items that were unread when the bell opened: they stay highlighted while it's open */
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());

  const onOpen = (o: boolean) => {
    setOpen(o);
    if (!o) { setFresh(new Set()); return; }
    setFresh(inbox.opened());
  };

  // Visitors get the way in instead
  if (!user) return loading ? null : <NavLogin color={color} />;
  const unread = inbox.unread;

  return (
    <Popover open={open} onOpenChange={onOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={unread ? `Powiadomienia: ${unread} nowych` : 'Powiadomienia'}
          className="relative self-stretch px-3 flex items-center hover:opacity-80 transition-opacity" style={{ color }}>
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute top-1/2 left-1/2 -translate-y-[calc(50%+9px)] translate-x-[2px] min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold leading-4 text-center text-white" style={{ background: C.primary }}>
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={6} className="w-[400px] max-w-[calc(100vw-16px)] p-0 overflow-hidden">
        <InboxPanel inbox={inbox} fresh={fresh} onClose={() => onOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
