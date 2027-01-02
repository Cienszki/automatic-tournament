'use client';

// What opens from the old navbar's bell (src/components/notify/NotificationBell.tsx) and from the frame's
// account item (src/features/site): the list of notifications, newest first, with what was new
// highlighted, a kind muted from an item with "Cofnij" to undo it, and the Discord view, which chooses
// which kinds also come as a DM, says why DMs don't arrive when Discord refuses them, and sends a test.
// Moved out of the bell in WP-09b, unchanged; loaded when it is about to open (index.ts).

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { BellOff, ChevronLeft } from 'lucide-react';
import { useTournament } from '@/context/TournamentContext';
import { Switch } from '@/components/ui/switch';
import { C, ink } from '@/components/stats-lab/kit';
import { count } from '@/lib/plural';
import { NOTIFY_ORDER, NOTIFY_TYPES, type NotifyType } from '@/lib/notify-types';
import type { InboxState } from './use-inbox';

function DiscordMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.6 1.3a18.4 18.4 0 0 0-5.6 0L8.6 3a19.7 19.7 0 0 0-4.9 1.4C.6 9 0 13.6.3 18.1a19.9 19.9 0 0 0 6 3l1.3-2.1a12.9 12.9 0 0 1-2-1l.5-.4a14.2 14.2 0 0 0 12 0l.5.4c-.6.4-1.3.7-2 1l1.3 2.1a19.8 19.8 0 0 0 6-3c.5-5.2-.8-9.7-3.6-13.7ZM8.5 15.4c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Zm7 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Z" />
    </svg>
  );
}

/** "**bold**" in the text (the same text goes to Discord, which renders it itself) */
function Rich({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*)/).map((p, i) => p.startsWith('**') && p.endsWith('**') ? <b key={i} style={{ color: C.heading }}>{p.slice(2, -2)}</b> : <React.Fragment key={i}>{p}</React.Fragment>)}</>;
}

function ago(iso: string): string {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (min < 1) return 'przed chwilą';
  if (min < 60) return `${count(min, 'minutę', 'minuty', 'minut')} temu`;
  const h = Math.round(min / 60);
  if (h < 24) return `${count(h, 'godzinę', 'godziny', 'godzin')} temu`;
  if (h < 48) return 'wczoraj';
  return new Date(iso).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' });
}

interface ViewProps {
  inbox: InboxState;
  onClose: () => void;
  /** Opens an address; else the router does. */
  go?: (href: string) => void;
  /** The kinds offered (the caster's only to those who get it); turned-off kinds are listed apart. */
  offered: NotifyType[];
  run: (p: Promise<void>) => void;
}

function InboxList({ inbox, fresh, onClose, go, offered, run, offNow, setOffNow, toDiscord }: ViewProps & {
  fresh: ReadonlySet<string>; offNow: NotifyType | null; setOffNow: (t: NotifyType | null) => void; toDiscord: () => void;
}) {
  const { box } = inbox;
  const router = useRouter();
  const dmOn = box ? offered.filter(t => box.discord.on[t]).length : 0;
  return (
    <>
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <span className="text-[15px] font-bold" style={{ color: C.heading }}>Powiadomienia</span>
        <button type="button" onClick={toDiscord} className="flex items-center gap-1.5 text-[12px] font-bold hover:underline underline-offset-4" style={{ color: C.muted }}
          title="Wybierz, co ma przychodzić na Discordzie">
          <DiscordMark className="w-4 h-4" />
          {box?.discord.linked ? (dmOn ? `${dmOn} z ${offered.length} na Discordzie` : 'Discord wyłączony') : 'Discord'}
        </button>
      </div>
      {offNow && box?.muted?.[offNow] && (
        <div className="flex items-center gap-3 px-5 pb-3 text-[13px]" style={{ color: C.text }}>
          <span className="flex-1 min-w-0">Wyłączone: <b style={{ color: C.heading }}>{NOTIFY_TYPES[offNow].label}</b></span>
          <button type="button" onClick={() => { run(inbox.setOff(offNow, false)); setOffNow(null); }} className="font-bold hover:underline underline-offset-4" style={{ color: C.primary }}>Cofnij</button>
        </div>
      )}
      <div className="max-h-[min(70vh,560px)] overflow-y-auto border-t" style={{ borderColor: ink(10) }}>
        {!box ? (
          <div className="px-5 py-8 text-[13px]" style={{ color: C.muted }}>Wczytuję…</div>
        ) : box.items.length === 0 ? (
          <div className="px-5 py-8 text-[13px]" style={{ color: C.muted }}>
            Tu pojawią się propozycje terminów, prośby o standina, przypomnienia o meczach i wiadomości od organizatorów.
          </div>
        ) : box.items.map(i => {
          const row = (
            <div className="relative pl-5 pr-11 py-3.5" style={{ background: fresh.has(i.id) ? `color-mix(in srgb, ${C.primary} 9%, transparent)` : undefined }}>
              {fresh.has(i.id) && <span className="absolute left-2 top-[22px] w-1.5 h-1.5 rounded-full" style={{ background: C.primary }} />}
              <div className="text-[14px] font-bold leading-snug" style={{ color: C.heading }}>{i.title}</div>
              <div className="mt-1 text-[13px] leading-snug whitespace-pre-line" style={{ color: C.text }}><Rich text={i.body} /></div>
              <div className="mt-1.5 text-[11px]" style={{ color: C.muted }}>{[i.tournament, ago(i.at)].filter(Boolean).join(' · ')}</div>
            </div>
          );
          const label = NOTIFY_TYPES[i.type]?.label;
          return (
            <div key={i.id} className="group relative border-b last:border-b-0" style={{ borderColor: ink(8) }}>
              {i.href
                ? <button type="button" className="block w-full text-left hover:brightness-125" onClick={() => { onClose(); (go ?? router.push)(i.href!); }}>{row}</button>
                : row}
              {label && !box.muted?.[i.type] && (
                <button type="button" aria-label={`Wyłącz powiadomienia: ${label}`} title={`Wyłącz powiadomienia: ${label}`}
                  onClick={() => { run(inbox.setOff(i.type, true)); setOffNow(i.type); }}
                  className="absolute right-3 top-3 p-1.5 opacity-40 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity" style={{ color: C.muted }}>
                  <BellOff className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function InboxDiscord({ inbox, onClose, offered, run, error, setError, back }: ViewProps & {
  error: string | null; setError: (e: string | null) => void; back: () => void;
}) {
  const { box } = inbox;
  const { tournament, getTournamentPath } = useTournament();
  const [testing, setTesting] = useState(false);
  const test = () => { setTesting(true); setError(null); inbox.test().catch((e) => setError((e as Error).message)).finally(() => setTesting(false)); };
  const off = box ? NOTIFY_ORDER.filter(t => box.muted?.[t]) : [];
  return (
    <div className="pb-4">
      <button type="button" onClick={back} className="flex items-center gap-1 px-4 pt-4 pb-3 text-[15px] font-bold" style={{ color: C.heading }}>
        <ChevronLeft className="w-4 h-4" />Na Discordzie
      </button>
      {!box?.discord.linked ? (
        <div className="px-5 py-3 text-[13px] border-t" style={{ borderColor: ink(10), color: C.text }}>
          <Link href={getTournamentPath('/account')} onClick={onClose} className="font-bold hover:underline underline-offset-4" style={{ color: C.primary }}>Połącz konto z Discordem</Link>,
          {' '}a bot napisze do ciebie, gdy coś się wydarzy.
        </div>
      ) : (
        <>
          {box.discord.problem === 'blocked' && (
            <div className="px-5 py-3 text-[13px] border-t" style={{ borderColor: ink(10), color: C.loss }}>
              Discord nie pozwala botowi do ciebie napisać. Dołącz do
              {tournament?.discordUrl ? <> <a href={tournament.discordUrl} target="_blank" rel="noreferrer" className="font-bold underline underline-offset-4">serwera turnieju</a></> : ' serwera turnieju'}
              {' '}i włącz wiadomości prywatne od jego członków.
            </div>
          )}
          <div className="border-t" style={{ borderColor: ink(10) }}>
            {offered.map(t => (
              <label key={t} className="flex items-center gap-4 px-5 py-3 border-b cursor-pointer" style={{ borderColor: ink(8) }}>
                <span className="flex-1 min-w-0">
                  <span className="block text-[14px] font-bold" style={{ color: C.heading }}>{NOTIFY_TYPES[t].label}</span>
                  <span className="block text-[12px]" style={{ color: C.muted }}>{NOTIFY_TYPES[t].hint}</span>
                </span>
                <Switch checked={box.discord.on[t]} onCheckedChange={v => run(inbox.toggle(t, v))} />
              </label>
            ))}
          </div>
          <div className="px-5 pt-3 flex items-center gap-3 text-[12px]">
            <button type="button" disabled={testing} onClick={test} className="font-bold uppercase tracking-widest hover:underline underline-offset-4 disabled:opacity-50" style={{ color: C.primary }}>
              {testing ? 'Wysyłam…' : 'Wyślij próbną wiadomość'}
            </button>
            {box.test === 'sent' && <span style={{ color: C.win }}>Wysłana, sprawdź Discord.</span>}
          </div>
        </>
      )}
      {off.length > 0 && (
        <div className="mt-4">
          <div className="px-5 pb-2 text-[15px] font-bold" style={{ color: C.heading }}>Wyłączone</div>
          <div className="border-t" style={{ borderColor: ink(10) }}>
            {off.map(t => (
              <div key={t} className="flex items-center gap-4 px-5 py-3 border-b" style={{ borderColor: ink(8) }}>
                <span className="flex-1 min-w-0">
                  <span className="block text-[14px] font-bold" style={{ color: C.muted }}>{NOTIFY_TYPES[t].label}</span>
                  <span className="block text-[12px]" style={{ color: C.muted }}>{NOTIFY_TYPES[t].hint}</span>
                </span>
                <button type="button" onClick={() => run(inbox.setOff(t, false))} className="text-[13px] font-bold hover:underline underline-offset-4" style={{ color: C.primary }}>Włącz</button>
              </div>
            ))}
          </div>
        </div>
      )}
      {error && <div className="px-5 pt-3 text-[13px] font-bold" style={{ color: C.loss }}>{error}</div>}
    </div>
  );
}

/** What opens from the bell (or the frame's avatar): the list, or the Discord settings. */
export function InboxPanel({ inbox, fresh, onClose, go }: Pick<ViewProps, 'inbox' | 'onClose' | 'go'> & { fresh: ReadonlySet<string> }) {
  const { box } = inbox;
  const [view, setView] = useState<'list' | 'discord'>('list');
  const [error, setError] = useState<string | null>(null);
  /** The type just turned off from an item, offered back with "Cofnij" */
  const [offNow, setOffNow] = useState<NotifyType | null>(null);
  const run = (p: Promise<void>) => { setError(null); p.catch((e) => setError((e as Error).message)); };
  const offered = box ? NOTIFY_ORDER.filter(t => !box.muted?.[t] && (t !== 'cast_schedule' || box.items.some(i => i.type === t))) : [];
  const shared = { inbox, onClose, go, offered, run };
  return view === 'list'
    ? <InboxList {...shared} fresh={fresh} offNow={offNow} setOffNow={setOffNow} toDiscord={() => setView('discord')} />
    : <InboxDiscord {...shared} error={error} setError={setError} back={() => { setView('list'); setError(null); }} />;
}
