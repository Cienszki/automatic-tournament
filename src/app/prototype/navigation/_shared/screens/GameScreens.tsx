'use client';

// Pick'em (the final places) and Fantasy (a line-up), each only where it is switched on. What the
// visitor picks stays in this browser.

import { X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { useNow, usePersona, useSeason } from '../context';
import { useKept } from '../kept';
import { PlaceLink } from '../nav';
import { FitText, Label, PlayerAvatar, TeamCrest } from '../pieces/basics';
import { PrimaryButton } from '../pieces/links';
import { RoleIcon, scoreOf, statsPlayer } from '../pieces/team';
import { words } from '../season/time';
import { ROLES, type Player, type Role } from '../season/world';
import { t } from '../text';
import { SignInButtons } from './AccountScreens';
import { NotFoundScreen } from './NotFoundScreen';
import { Screen, type ScreenProps } from './Screen';

const BUCKETS = [{ from: 1, to: 1 }, { from: 2, to: 2 }, { from: 3, to: 4 }, { from: 5, to: 8 }, { from: 9, to: 12 }];
type Bucket = (typeof BUCKETS)[number];
const sizeOf = (b: Bucket) => b.to - b.from + 1;

function BucketView({ bucket, ids, open, on, choose, drop, put }: { bucket: Bucket; ids: string[]; open: boolean; on: boolean; choose: () => void; drop: (id: string) => void; put: (id: string) => void }) {
  const season = useSeason();
  const free = ids.length < sizeOf(bucket);
  return (
    <section onDragOver={(e) => { if (open && free) e.preventDefault(); }} onDrop={(e) => { e.preventDefault(); put(e.dataTransfer.getData('text')); }}>
      <button type="button" disabled={!open} aria-pressed={on} onClick={choose} className="w-full flex items-baseline justify-between py-1.5 text-left font-semibold">
        <span>{bucket.from === bucket.to ? t('pickem.place', { n: bucket.from }) : t('pickem.places', { from: bucket.from, to: bucket.to })}</span>
        <span className="text-[13px] font-normal tabular-nums" style={{ color: 'var(--ink-muted)' }}>{ids.length}/{sizeOf(bucket)}</span>
      </button>
      <ul className="grid content-start" style={{ borderLeft: `3px solid ${on && open ? 'var(--accent)' : 'var(--line-strong)'}`, minHeight: sizeOf(bucket) * 42 }}>
        {ids.map((id) => {
          const x = season.team(id);
          return x && (
            <li key={id}>
              <button type="button" disabled={!open} onClick={() => drop(id)} className="group w-full flex items-center gap-2.5 px-2.5 min-h-[42px] text-left hover:bg-[var(--wash)]">
                <TeamCrest team={x} size={26} /><span className="flex-1 min-w-0 text-[14px] leading-tight [overflow-wrap:anywhere]">{x.name}</span>
                {open && <X className="w-4 h-4 opacity-40 group-hover:opacity-100" aria-label={t('pickem.remove')} />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function PickemScreen(props: ScreenProps) {
  const season = useSeason();
  const persona = usePersona();
  const [picks, setPicks] = useKept<string[][]>(`nav-pickem:${season.world.slug}`, BUCKETS.map(() => []));
  const [target, setTarget] = useState(0);
  const [sent, setSent] = useState(false);
  const locks = Math.min(...season.world.matches.filter((m) => m.stageKind === 'bracket' && !m.bye).map((m) => m.start));
  const open = useNow(30_000) < locks;
  const w = Number.isFinite(locks) ? words(locks, season.zone) : null;
  if (!season.has.pickem) return <NotFoundScreen {...props} />;
  if (persona.key === 'guest') {
    return <Screen {...props} heading={t('places.pickem')}><div className="py-10 flex flex-col items-center gap-5 text-center"><p className="text-lg">{t('pickem.join')}</p><SignInButtons after={{ kind: 'pickem' }} className="justify-center" /></div></Screen>;
  }
  const buckets = BUCKETS.filter((b) => b.to <= Math.max(4, season.teams.length));
  const inBucket = (i: number) => (picks[i] ?? []).filter((id) => season.team(id));
  const free = (i: number) => i >= 0 && i < buckets.length && inBucket(i).length < sizeOf(buckets[i]);
  const put = (id: string, i: number) => {
    if (!open || !free(i) || !season.team(id)) return;
    const next = buckets.map((_, n) => inBucket(n).filter((x) => x !== id));
    next[i] = [...next[i], id];
    setPicks(next);
    setSent(false);
    if (next[i].length >= sizeOf(buckets[i])) { const n = next.findIndex((l, k) => l.length < sizeOf(buckets[k])); if (n >= 0) setTarget(n); }
  };
  const drop = (id: string) => { setPicks(picks.map((l) => l.filter((x) => x !== id))); setSent(false); };
  const placed = new Set(buckets.flatMap((_, i) => inBucket(i)));
  const full = buckets.every((b, i) => inBucket(i).length === sizeOf(b));
  const pool = season.teams.filter((x) => !placed.has(x.id));
  return (
    <Screen {...props} heading={t('places.pickem')} under={w && <p className="text-center mt-2 text-[14px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{t(open ? 'pickem.until' : 'pickem.locked', { date: w.dateLong, time: w.time })}</p>}>
      <div className="mx-auto max-w-6xl grid gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)]">
        <ul className="grid gap-x-4 grid-cols-2 md:grid-cols-1 lg:grid-cols-2 content-start">
          {pool.map((x) => (
            <li key={x.id}>
              <button type="button" draggable={open} disabled={!open} onDragStart={(e) => e.dataTransfer.setData('text', x.id)} onClick={() => put(x.id, free(target) ? target : buckets.findIndex((_, i) => free(i)))}
                className="w-full flex items-center gap-2.5 px-2 min-h-[44px] text-left hover:bg-[var(--wash)] disabled:opacity-60" style={{ borderLeft: '2px solid var(--line-strong)' }}>
                <TeamCrest team={x} size={26} /><span className="min-w-0 text-[14px] leading-tight [overflow-wrap:anywhere]">{x.name}</span>
              </button>
            </li>
          ))}
        </ul>
        <div>
          <div className="grid gap-x-8 gap-y-6 grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3">
            {buckets.map((b, i) => <BucketView key={b.from} bucket={b} ids={inBucket(i)} open={open} on={i === target} choose={() => setTarget(i)} drop={drop} put={(id) => put(id, i)} />)}
          </div>
          {open && (
            <div className="mt-8 flex flex-wrap justify-end gap-4">
              <button type="button" onClick={() => { setPicks(BUCKETS.map(() => [])); setTarget(0); setSent(false); }} className="px-4 py-3 text-sm hover:underline underline-offset-4">{t('pickem.reset')}</button>
              <PrimaryButton disabled={!full || sent} onClick={() => setSent(true)}>{t(sent ? 'pickem.sent' : 'pickem.send')}</PrimaryButton>
            </div>
          )}
        </div>
      </div>
    </Screen>
  );
}

/** A player's price in the fantasy: their average score, rounded; before any game, a share of MMR. */
const priceOf = (score: number | null, p: Player): number => Math.max(5, Math.round(score ?? (p.mmr ? p.mmr / 600 : 8)));
const BUDGET = 60;

export function FantasyScreen(props: ScreenProps) {
  const season = useSeason();
  const persona = usePersona();
  const [line, setLine] = useKept<Partial<Record<Role, string>>>(`nav-fantasy:${season.world.slug}`, {});
  const [role, setRole] = useState<Role>('Carry');
  const players = useMemo(() => season.players.filter((p) => p.role && !p.substitute)
    .map((p) => { const s = scoreOf(season, p.id); return { p, s, price: priceOf(s, p) }; }).sort((a, b) => b.price - a.price), [season]);
  if (!season.has.fantasy) return <NotFoundScreen {...props} />;
  if (persona.key === 'guest') {
    return <Screen {...props} heading={t('places.fantasy')}><div className="py-10 flex flex-col items-center gap-5 text-center"><p className="text-lg">{t('fantasy.join')}</p><SignInButtons after={{ kind: 'fantasy' }} className="justify-center" /></div></Screen>;
  }
  const byId = new Map(players.map((x) => [x.p.id, x]));
  const left = BUDGET - Object.values(line).reduce((s, id) => s + (byId.get(id ?? '')?.price ?? 0), 0);
  const unit = season.units[season.unitIndex];
  return (
    <Screen {...props} heading={t('places.fantasy')} under={<p className="text-center mt-2 tabular-nums" style={{ color: 'var(--ink-muted)' }}>{[unit?.label, t('fantasy.left', { n: left, all: BUDGET })].filter(Boolean).join(' · ')}</p>}>
      <div className="mx-auto max-w-6xl">
        <ul className="grid grid-cols-5 gap-2 sm:gap-6 mb-8">
          {ROLES.map((r) => {
            const x = byId.get(line[r] ?? '');
            return (
              <li key={r} className="min-w-0">
                <button type="button" aria-pressed={r === role} onClick={() => setRole(r)} className="w-full flex flex-col items-center gap-2 pt-4 pb-3 min-w-0 hover:bg-[var(--wash)]" style={{ borderBottom: `3px solid ${r === role ? 'var(--accent)' : 'var(--line)'}` }}>
                  {x ? <PlayerAvatar player={x.p} size={64} className="max-sm:!w-11 max-sm:!h-11" ring="var(--accent)" /> : <span className="w-11 h-11 sm:w-16 sm:h-16 rounded-full grid place-items-center" style={{ border: '2px dashed var(--line-strong)' }}><RoleIcon role={r} className="w-5 h-5" /></span>}
                  <FitText text={x?.p.name ?? r} max={16} min={10} lines={2} className="font-bold text-center" style={{ color: x ? 'var(--ink-title)' : 'var(--ink-muted)' }} />
                  <span className="text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{x ? x.price : ' '}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <Label right={t('fantasy.price')}>{role}</Label>
        <ul className="grid gap-x-10 lg:grid-cols-2">
          {players.filter((x) => x.p.role === role).map((x) => {
            const on = line[role] === x.p.id;
            const ok = on || left + (byId.get(line[role] ?? '')?.price ?? 0) >= x.price;
            const games = statsPlayer(season, x.p.id)?.games ?? 0;
            return (
              <li key={`${x.p.teamId}-${x.p.id}`} style={{ borderBottom: '1px solid var(--line)' }}>
                <button type="button" disabled={!ok} aria-pressed={on} onClick={() => setLine({ ...line, [role]: on ? undefined : x.p.id })} className={cn('w-full flex items-center gap-3 min-h-[52px] px-2 text-left hover:bg-[var(--wash)] disabled:opacity-40')} style={on ? { background: 'var(--accent-wash)' } : undefined}>
                  <PlayerAvatar player={x.p} size={34} />
                  <span className="flex-1 min-w-0"><span className="block truncate font-semibold">{x.p.name}</span><span className="block truncate text-[12px]" style={{ color: 'var(--ink-muted)' }}>{[season.world.teamById.get(x.p.teamId)?.name, games ? t('common.games', { n: games }) : null].filter(Boolean).join(' · ')}</span></span>
                  <span className="tabular-nums text-[14px]" style={{ color: 'var(--ink-muted)' }}>{x.s === null ? '' : `${x.s.toFixed(1)} ${t('common.points')}`}</span>
                  <span className="w-9 text-right font-logik-extended-bold tabular-nums text-lg" style={{ color: 'var(--ink-heading)' }}>{x.price}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {season.hasStats && <p className="mt-6 text-center"><PlaceLink to={{ kind: 'stats-page', id: 'rankingi' }} className="py-2 text-sm hover:underline underline-offset-4">{t('fantasy.rankings')}</PlaceLink></p>}
      </div>
    </Screen>
  );
}
