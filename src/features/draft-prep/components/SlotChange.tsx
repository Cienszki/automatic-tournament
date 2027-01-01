'use client';

// Who plays in a place of the five: back to the roster, a reported stand-in, one from an earlier match,
// the bench, or anybody by nick or by a link to a profile. Both line-ups stand in one panel in the head.

import { Plus, Undo2 } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Face, Fit } from '@/features/stats/view';
import { accountIn, type Slot } from '../domain/lineup';
import { toSteam64 } from '../domain/context';
import { COLOR, RoleGlyph, positionOf, usePrepWords } from './pieces';
import { Pop } from './Pop';
import { usePrep, type Side } from './prep-state';
import { accountOfAddress, searchPeople, type Found } from './sources';

const WAIT_MS = 400;
/** People found by the nick being typed, or the account behind a named Steam address (empty: it cannot be read). */
function useLookup(q: string): { found: Found[] | null; address: string | null } {
  const [found, setFound] = useState<Found[] | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  useEffect(() => {
    setFound(null);
    setAddress(null);
    const s = q.trim();
    const named = /steamcommunity\.com\/id\//.test(s);
    if (!named && (s.length < 3 || accountIn(s))) return;
    let left = false;
    const timer = window.setTimeout(() => {
      if (named) void accountOfAddress(s).then((x) => { if (!left) setAddress(x); });
      else void searchPeople(s).then((x) => { if (!left) setFound(x); });
    }, WAIT_MS);
    return () => { left = true; window.clearTimeout(timer); };
  }, [q]);
  return { found, address };
}

function SlotList({ side, place, close }: { side: Side; place: number; close: () => void }) {
  const t = usePrepWords();
  const [q, setQ] = useState('');
  const { found, address } = useLookup(q);
  const now = side.line[place];
  const replaces = now.origin === 'roster' ? now.name : now.replaces;
  const put = (slot: Slot | null) => { close(); side.setSlot(place, slot); };
  const someone = (sid32: string, name: string, avatar: string | null = null, origin: Slot['origin'] = 'manual') => put({ key: sid32, sid32, sid64: toSteam64(sid32), name, avatar, role: now.role, origin, replaces });
  const past = side.team.pastStandins.filter((x) => !side.line.some((l) => l.sid32 === x.sid32)).slice(0, 6);
  const account = accountIn(q) ?? (address || null);
  return (
    <>
      <b className="block mb-2">{t('slot.title', { role: positionOf(now), name: now.name })}</b>
      {now.origin !== 'roster' && <button type="button" className="pp-opt" onClick={() => put(null)}><Undo2 aria-hidden />{t('slot.restore')}</button>}
      {side.waiting.length > 0 && <span className="pp-cap">{t('slot.waiting')}</span>}
      {side.waiting.map((x) => <button key={x.sid32} type="button" className="pp-opt" onClick={() => someone(x.sid32, x.name, null, 'pending')}><span className="flex-1">{x.name}</span><span className="stat-muted">{x.games.length ? t('slot.games', { games: x.games.join(', ') }) : t('slot.series')}</span></button>)}
      {past.length > 0 && <span className="pp-cap">{t('slot.past', { team: side.team.name })}</span>}
      {past.map((x) => <button key={x.sid32} type="button" className="pp-opt" onClick={() => someone(x.sid32, x.name)}><span className="flex-1">{x.name}</span><span className="stat-muted">{t('slot.matches', { n: x.matches })}</span></button>)}
      {side.bench.length > 0 && <span className="pp-cap">{t('slot.bench')}</span>}
      {side.bench.map((x) => <button key={x.key} type="button" className="pp-opt" onClick={() => put({ ...x, role: now.role, replaces })}><Face person={x} size={26} /><span className="flex-1">{x.name}</span><span className="stat-muted">{positionOf(x)}</span></button>)}
      <span className="pp-cap">{t('slot.anyone')}</span>
      <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key !== 'Escape') e.stopPropagation(); }} className="pp-input" aria-label={t('slot.field')} />
      {address === '' && <p className="pp-bad">{t('slot.badLink')}</p>}
      {account && <button type="button" className="pp-opt" onClick={() => someone(account, t('slot.accountName', { account }))}><Plus aria-hidden />{t('slot.account', { account })}</button>}
      {found?.slice(0, 8).map((x) => <button key={x.account} type="button" className="pp-opt" onClick={() => someone(x.account, x.name, x.avatar ?? null)}><Face person={{ name: x.name, avatar: x.avatar ?? null }} size={26} /><span className="flex-1 truncate">{x.name}</span><span className="stat-muted tabular-nums">{x.account}</span></button>)}
      {found?.length === 0 && <p className="mt-2 stat-muted">{t('slot.nobody')}</p>}
    </>
  );
}

export function SlotChange({ side, place }: { side: Side; place: number }) {
  const t = usePrepWords();
  return <Pop width={380} className="pp-link" title={t('slot.changeTitle', { role: positionOf(side.line[place]) })} button={t('slot.change')}>{(close) => <SlotList side={side} place={place} close={close} />}</Pop>;
}

/** Where a player who is not the roster's own comes from. */
export function useOrigin(): (slot: Slot) => string | null {
  const t = usePrepWords();
  return ({ origin, replaces }) => (origin === 'roster' ? null : replaces ? t('origin.instead', { origin: t(`origin.${origin}`), name: replaces }) : t(`origin.${origin}`));
}

function LineUp({ side }: { side: Side }): ReactNode {
  const origin = useOrigin();
  return (
    <div className="min-w-0">
      <Fit text={side.team.name} max={18} min={10} style={{ color: COLOR[side.key] }} />
      {side.line.map((slot, i) => (
        <div key={slot.key} className="pp-slot">
          <RoleGlyph role={slot.role} /><Face person={slot} size={32} />
          <span className="flex-1 min-w-0 leading-tight"><Fit text={slot.name} max={15} style={{ color: 'var(--ink)' }} />{slot.origin !== 'roster' && <span className="block truncate text-[12.5px] stat-mark">{origin(slot)}</span>}</span>
          <SlotChange side={side} place={i} />
        </div>
      ))}
    </div>
  );
}

/** Both line-ups with a change for every place. */
export function Standins() {
  const t = usePrepWords();
  const { us, them } = usePrep();
  const changed = [...us.line, ...them.line].filter((s) => s.origin !== 'roster').length;
  const waiting = us.waiting.length + them.waiting.length;
  const more = [changed ? t('standinsChanged', { n: changed }) : null, waiting ? t('standinsWaiting', { n: waiting }) : null].filter(Boolean).join(', ');
  return <Pop width={700} className="pp-link" button={`${t('standins')}${more ? `: ${more}` : ''}`}>{() => <div className="grid gap-8 min-[640px]:grid-cols-2"><LineUp side={us} /><LineUp side={them} /></div>}</Pop>;
}
