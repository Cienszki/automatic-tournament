'use client';

// The signed-in account's inbox (/api/inbox), polled while the tab is visible, and what can be done with
// it. What opens it is InboxPanel.tsx; this part runs on every page, so it loads nothing of the panel.

import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import type { InboxItem, NotifyType } from '@/lib/notify-types';

export interface Inbox {
  items: InboxItem[];
  unread: number;
  /** Types the person turned off: no bell item, no DM */
  muted: Record<NotifyType, boolean>;
  discord: { linked: boolean; problem: string | null; on: Record<NotifyType, boolean> };
  test?: 'sent' | 'blocked' | 'failed' | 'off';
}

const POLL_MS = 90_000;

export interface InboxState {
  /** The inbox as the server last gave it; null until the first answer, or for a guest. */
  box: Inbox | null;
  unread: number;
  /** Opening: marks everything read (or reads it again) and gives the items that were new. */
  opened: () => Set<string>;
  setOff: (type: NotifyType, off: boolean) => Promise<void>;
  toggle: (type: NotifyType, on: boolean) => Promise<void>;
  test: () => Promise<void>;
}

/** The signed-in account's inbox, polled while the tab is visible; null-like for a guest. */
export function useInbox(user: User | null): InboxState {
  const [box, setBox] = useState<Inbox | null>(null);

  const call = useCallback(async (method: 'GET' | 'POST' | 'PUT', body?: object): Promise<Inbox> => {
    const token = await user!.getIdToken();
    const r = await fetch('/api/inbox', { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Coś poszło nie tak');
    return j;
  }, [user]);

  // Poll while the tab is visible. A newer item than the last poll's is announced to the rest of
  // the page (the card game refreshes its challenges on a 'duel' one). The bell no longer listens to
  // Firestore: the shell of every page reads no database in the browser (WP-08).
  useEffect(() => {
    if (!user) { setBox(null); return; }
    let stop = false;
    let newest: string | null | undefined;
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      call('GET').then(b => {
        if (stop) return;
        setBox(b);
        const top = b.items[0];
        if (newest !== undefined && top && top.id !== newest) {
          window.dispatchEvent(new CustomEvent('inbox:new', { detail: { type: top.type, href: top.href } }));
        }
        newest = top?.id ?? null;
      }).catch(() => {});
    };
    load();
    const t = setInterval(load, POLL_MS);
    document.addEventListener('visibilitychange', load);
    return () => { stop = true; clearInterval(t); document.removeEventListener('visibilitychange', load); };
  }, [user, call]);

  const opened = () => {
    const unread = box?.items.filter(i => !i.read).map(i => i.id) ?? [];
    if (box?.unread) call('POST', { read: 'all' }).then(setBox).catch(() => {});
    else if (user) call('GET').then(setBox).catch(() => {});
    return new Set(unread);
  };
  const toggle = async (t: NotifyType, on: boolean) => {
    if (!box) return;
    setBox({ ...box, discord: { ...box.discord, on: { ...box.discord.on, [t]: on } } });
    setBox(await call('PUT', { discord: { [t]: on } }));
  };
  const setOff = async (t: NotifyType, off: boolean) => {
    if (!box) return;
    setBox({ ...box, muted: { ...box.muted, [t]: off } });
    setBox(await call('POST', { mute: t, ...(off ? {} : { on: true }) }));
  };
  const test = async () => {
    const b = await call('POST', { test: true });
    setBox(b);
    if (b.test === 'failed' || b.test === 'off') throw new Error('Nie udało się wysłać wiadomości. Spróbuj później.');
  };
  return { box, unread: box?.unread ?? 0, opened, setOff, toggle, test };
}
