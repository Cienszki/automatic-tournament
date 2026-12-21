'use client';

// Pick'em and Fantasy (WP-85), each only where the tournament has it, as the live site plays them
// (season/games.ts has the rules). Each page says what the game is, lets a signed-in visitor play
// until the deadline, then shows their entry scored as results come in and the ranking of everyone
// who plays. A guest sees the game, the ranking and how to join. What the visitor picks stays in
// this browser; the other players are a fixture.

import { Check, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { useNow, usePersona, useSeason } from '../context';
import { useKept } from '../kept';
import { useNav } from '../nav';
import { FitText, Label, PlayerAvatar, TeamCrest, useBox } from '../pieces/basics';
import { PrimaryButton } from '../pieces/links';
import { RoleIcon, scoreOf } from '../pieces/team';
import {
  bucketsFor, bracketSize, costOf, entrantLineup, entrantPicks, entrants, fantasyRounds, knownPlaces, lineupPoints, pickemLock, pricingOf,
  roundScores, scorePicks, type Bucket, type Lineup, type PickState, type Picks,
} from '../season/games';
import { words } from '../season/time';
import { ROLES, type Player, type Role } from '../season/world';
import { t } from '../text';
import { SignInButtons } from './AccountScreens';
import { NotFoundScreen } from './NotFoundScreen';
import { Screen, type ScreenProps } from './Screen';

const muted = { color: 'var(--ink-muted)' } as const;
const ENTRANTS = 23;

/** The game in one line, and how to join for a guest. */
function Pitch({ text, join, after }: { text: string; join?: string; after?: 'pickem' | 'fantasy' }) {
  return (
    <div className="max-w-[62ch]">
      <p className="text-[16px] leading-relaxed">{text}</p>
      {join && after && <div className="mt-5 flex flex-col gap-4"><p className="font-bold" style={{ color: 'var(--ink-heading)' }}>{join}</p><SignInButtons after={{ kind: after }} /></div>}
    </div>
  );
}

/** Everyone who plays, best first; the visitor's row is marked, the leader's points in the accent colour. */
function Ranking({ rows, title, right }: { rows: { id: string; name: string; avatar: string | null; points: number; sub?: string; me?: boolean }[]; title: string; right?: string }) {
  const sorted = [...rows].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'pl'));
  const top = sorted[0]?.points ?? 0;
  return (
    <section className="min-w-0">
      <Label right={right}>{title}</Label>
      <ol>
        {sorted.map((r, i) => (
          <li key={r.id} className="flex items-center gap-3 py-2 px-2" style={{ borderBottom: '1px solid var(--line)', background: r.me ? 'var(--accent-wash)' : undefined }}>
            <span className="w-6 text-right tabular-nums text-[13px]" style={muted}>{i + 1}</span>
            <PlayerAvatar player={r} size={28} />
            <span className="flex-1 min-w-0"><FitText text={r.me ? `${r.name} · ${t('pickemGame.you')}` : r.name} max={15} min={10} className={cn(r.me && 'font-bold')} />{r.sub && <span className="block text-[12px]" style={muted}>{r.sub}</span>}</span>
            <span className="font-logik-extended-bold tabular-nums text-[17px]" style={{ color: top > 0 && r.points === top ? 'var(--mark)' : 'var(--ink-heading)' }}>{r.points % 1 ? r.points.toFixed(1) : r.points}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// -- Pick'em ------------------------------------------------------------------------------------

const bucketName = (b: Bucket) => (b.from === b.to ? t('pickemGame.place', { n: b.from }) : t('pickemGame.places', { from: b.from, to: b.to }));

function TeamLine({ id, state, onClick, drag, open }: { id: string; state?: PickState; onClick?: () => void; drag?: boolean; open?: boolean }) {
  const season = useSeason();
  const x = season.team(id) ?? season.world.teamById.get(id) ?? null;
  if (!x) return null;
  const body = (
    <>
      <TeamCrest team={x} size={26} />
      <span className={cn('flex-1 min-w-0', state === 'miss' && 'line-through')}><FitText text={x.name} max={14} min={10} lines={2} className="leading-tight" /></span>
      {state === 'hit' && <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--mark)' }} aria-label={t('pickemGame.hit')} />}
      {state === 'miss' && <span className="sr-only">{t('pickemGame.miss')}</span>}
      {open && onClick && state === undefined && drag === false && <X className="w-4 h-4 opacity-40 group-hover:opacity-100" aria-label={t('pickem.remove')} />}
    </>
  );
  const cls = cn('group w-full flex items-center gap-2.5 px-2.5 min-h-[42px] text-left', state === 'miss' && 'opacity-45', onClick && 'hover:bg-[var(--wash)]');
  return onClick
    ? <button type="button" className={cls} onClick={onClick} draggable={drag} onDragStart={(e) => e.dataTransfer.setData('text', id)}>{body}</button>
    : <div className={cls} style={state === 'hit' ? { color: 'var(--ink-title)', fontWeight: 700 } : undefined}>{body}</div>;
}

function BucketColumn({ b, ids, on, open, choose, put, drop, states, preview }: { b: Bucket; ids: string[]; on?: boolean; open: boolean; choose?: () => void; put?: (id: string) => void; drop?: (id: string) => void; states?: Map<string, PickState>; preview?: boolean }) {
  const size = b.to - b.from + 1;
  return (
    <section onDragOver={(e) => { if (open && ids.length < size) e.preventDefault(); }} onDrop={(e) => { e.preventDefault(); put?.(e.dataTransfer.getData('text')); }}>
      <button type="button" disabled={!open} aria-pressed={on} onClick={choose} className="w-full flex items-baseline justify-between gap-3 py-1.5 text-left">
        <span className="font-bold">{bucketName(b)}</span>
        <span className="text-[13px] tabular-nums" style={muted}>{open ? `${ids.length}/${size} · ` : ''}{t('pickemGame.points', { n: b.points })}</span>
      </button>
      <ul className="grid content-start" style={{ borderLeft: `3px solid ${on && open ? 'var(--accent)' : 'var(--line-strong)'}`, minHeight: preview ? 24 : size * 42 }}>
        {ids.map((id) => <li key={id}><TeamLine id={id} open={open} drag={false} state={states?.get(id)} onClick={open && drop ? () => drop(id) : undefined} /></li>)}
      </ul>
    </section>
  );
}

export function PickemScreen(props: ScreenProps) {
  const season = useSeason();
  const persona = usePersona();
  const now = useNow(30_000);
  const [box, size] = useBox<HTMLDivElement>();
  const buckets = useMemo(() => bucketsFor(bracketSize(season)), [season]);
  const [kept, setKept] = useKept<{ picks: Picks; sent: boolean }>(`nav-pickem2:${season.world.slug}`, { picks: {}, sent: false });
  const [target, setTarget] = useState(0);
  const lock = pickemLock(season);
  const open = now < lock;
  const known = useMemo(() => knownPlaces(season), [season]);
  const over = season.phase === 'over';
  const guest = persona.key === 'guest';
  const people = useMemo(() => entrants(season, ENTRANTS, persona.name), [season, persona.name]);
  if (!season.has.pickem) return <NotFoundScreen {...props} />;

  const w = Number.isFinite(lock) ? words(lock, season.zone) : null;
  // After the deadline a signed-in visitor who never sent picks in this browser has the fixture's.
  const mine: Picks | null = guest ? null : kept.sent || open ? kept.picks : entrantPicks(season, `me:${persona.name}`, buckets);
  const valid = (id: string) => !!season.team(id);
  const inBucket = (i: number) => (mine?.[buckets[i].id] ?? []).filter(valid);
  const free = (i: number) => i >= 0 && i < buckets.length && inBucket(i).length < buckets[i].to - buckets[i].from + 1;
  const write = (picks: Picks) => setKept({ picks, sent: false });
  const put = (id: string, i: number) => {
    if (!open || !free(i) || !valid(id)) return;
    const next: Picks = Object.fromEntries(buckets.map((b, n) => [b.id, inBucket(n).filter((x) => x !== id)]));
    next[buckets[i].id] = [...next[buckets[i].id], id];
    write(next);
    if (!free(i)) { const n = buckets.findIndex((_, k) => k !== i && (next[buckets[k].id]?.length ?? 0) < buckets[k].to - buckets[k].from + 1); if (n >= 0) setTarget(n); }
  };
  const drop = (id: string) => write(Object.fromEntries(buckets.map((b, n) => [b.id, inBucket(n).filter((x) => x !== id)])));
  const placed = new Set(buckets.flatMap((_, i) => inBucket(i)));
  const full = buckets.every((_, i) => !free(i));
  const wide = size.w >= 1024;

  const scored = !open;
  const myScore = mine && scored ? scorePicks(mine, buckets, known, over) : null;
  const rows = scored ? [
    ...people.map((p) => ({ ...p, points: scorePicks(entrantPicks(season, p.id, buckets), buckets, known, over).points })),
    ...(myScore && persona.name ? [{ id: 'me', name: persona.name, avatar: persona.avatar, points: myScore.points, me: true }] : []),
  ] : [];
  const under = w && <p className="text-center mt-2 text-[14px] tabular-nums" style={muted}>{[t(open ? 'pickemGame.deadline' : 'pickemGame.closed', { date: w.dateLong, time: w.time }), t('pickemGame.entrants', { n: people.length + (guest ? 0 : 1) })].join(' · ')}</p>;

  return (
    <Screen {...props} heading={t('places.pickem')} under={under}>
      <div ref={box} className="mx-auto max-w-[1500px] pt-2">
        {open ? (
          <>
            <Pitch text={t('pickemGame.pitch')} join={guest ? t('pickemGame.join') : undefined} after="pickem" />
            <div className={cn('mt-8 grid gap-x-12 gap-y-8', wide ? 'grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]' : 'grid-cols-1')}>
              {!guest && (
                <section onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); drop(e.dataTransfer.getData('text')); }}>
                  <Label right={String(season.teams.length - placed.size)}>{t('pickemGame.pool')}</Label>
                  <p className="text-[13px] mb-2" style={muted}>{t('pickemGame.poolHint')}</p>
                  <ul className={cn('grid gap-x-4', size.w >= 480 && 'grid-cols-2', wide && 'grid-cols-1 xl:grid-cols-2')}>
                    {season.teams.filter((x) => !placed.has(x.id)).map((x) => <li key={x.id} style={{ borderLeft: '2px solid var(--line-strong)' }}><TeamLine id={x.id} drag onClick={() => put(x.id, free(target) ? target : buckets.findIndex((_, i) => free(i)))} /></li>)}
                  </ul>
                </section>
              )}
              <div className={cn(guest && wide && 'col-span-2')}>
                <div className={cn('grid gap-x-8 gap-y-6', size.w >= 420 && 'grid-cols-2', size.w >= 900 && 'grid-cols-3')}>
                  {buckets.map((b, i) => <BucketColumn key={b.id} b={b} preview={guest} ids={guest ? [] : inBucket(i)} on={!guest && i === target} open={!guest} choose={() => setTarget(i)} put={(id) => put(id, i)} drop={drop} />)}
                </div>
                {!guest && (
                  <div className="mt-8 flex flex-wrap items-center justify-end gap-4">
                    {kept.sent && w && <p className="mr-auto text-[14px]" style={muted}>{t('pickemGame.change', { date: w.dateLong, time: w.time })}</p>}
                    <button type="button" onClick={() => { write({}); setTarget(0); }} className="px-4 py-3 text-sm hover:underline underline-offset-4">{t('pickem.reset')}</button>
                    <PrimaryButton disabled={!full || kept.sent} onClick={() => setKept({ picks: kept.picks, sent: true })}>{t(kept.sent ? 'pickem.sent' : 'pickem.send')}</PrimaryButton>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className={cn('grid gap-x-14 gap-y-10', wide ? 'grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]' : 'grid-cols-1')}>
            <section className="min-w-0">
              {guest ? <Pitch text={t('pickemGame.pitch')} /> : (
                <>
                  <Label right={myScore ? `${t('pickemGame.points', { n: myScore.points })} · ${t('pickemGame.open')} ${myScore.possible - myScore.points}` : undefined}>{over ? t('pickemGame.final') : t('pickemGame.yours')}</Label>
                  <div className={cn('mt-3 grid gap-x-8 gap-y-6', size.w >= 420 && 'grid-cols-2', size.w >= 1200 && 'grid-cols-3')}>
                    {buckets.map((b, i) => <BucketColumn key={b.id} b={b} ids={inBucket(i)} open={false} states={myScore?.state} />)}
                  </div>
                </>
              )}
            </section>
            <Ranking title={t('pickemGame.table')} rows={rows} />
          </div>
        )}
      </div>
    </Screen>
  );
}

// -- Fantasy ------------------------------------------------------------------------------------

function Slot({ role, player, price, points, on, onClick }: { role: Role; player: Player | null; price: string | null; points: number | null | undefined; on: boolean; onClick?: () => void }) {
  const season = useSeason();
  const body = (
    <>
      {player ? <PlayerAvatar player={player} size={64} className="max-sm:!w-11 max-sm:!h-11" ring={on ? 'var(--accent)' : undefined} /> : <span className="w-11 h-11 sm:w-16 sm:h-16 rounded-full grid place-items-center" style={{ border: '2px dashed var(--line-strong)' }}><RoleIcon role={role} className="w-5 h-5" /></span>}
      <FitText text={player?.name ?? role} max={16} min={10} lines={2} className="font-bold text-center" style={{ color: player ? 'var(--ink-title)' : 'var(--ink-muted)' }} />
      <span className="text-[12px] text-center leading-tight min-h-[2.4em]" style={muted}>{player ? [season.world.teamById.get(player.teamId)?.name, price].filter(Boolean).join(' · ') : t('fantasyGame.pick')}</span>
      {points !== undefined && <span className="font-logik-extended-bold tabular-nums text-[18px]" style={{ color: points ? 'var(--ink-heading)' : 'var(--ink-muted)' }}>{points === null ? '–' : points.toFixed(1)}</span>}
    </>
  );
  const cls = 'w-full flex flex-col items-center gap-1.5 pt-4 pb-3 min-w-0';
  return onClick
    ? <button type="button" aria-pressed={on} onClick={onClick} className={cn(cls, 'hover:bg-[var(--wash)]')} style={{ borderBottom: `3px solid ${on ? 'var(--accent)' : 'var(--line)'}` }}>{body}</button>
    : <div className={cls} style={{ borderBottom: '3px solid var(--line)' }}>{body}</div>;
}

export function FantasyScreen(props: ScreenProps) {
  const season = useSeason();
  const persona = usePersona();
  const nav = useNav();
  const now = useNow(30_000);
  const [box, size] = useBox<HTMLDivElement>();
  const [kept, setKept] = useKept<Record<string, Lineup>>(`nav-fantasy2:${season.world.slug}`, {});
  const [role, setRole] = useState<Role>('Carry');
  const [saved, setSaved] = useState(false);
  const [scope, setScope] = useState<'round' | 'season'>('round');
  const rounds = useMemo(() => fantasyRounds(season), [season]);
  // Each round's scores once per moment, not once per entrant.
  const scoresOf = useMemo(() => { const kept = new Map<string, Map<string, number>>(); return (r: (typeof rounds)[number]) => { if (!kept.has(r.key)) kept.set(r.key, roundScores(season, r)); return kept.get(r.key)!; }; }, [season]);
  const players = useMemo(() => season.players.filter((p) => p.role && !p.substitute), [season]);
  const byId = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const people = useMemo(() => entrants(season, ENTRANTS, persona.name), [season, persona.name]);
  const pricing = useMemo(() => pricingOf(season, players, (id) => scoreOf(season, id)), [season, players]);
  const { budget, price: priceOf } = pricing;
  const unit = (n: number) => (pricing.mmr ? t('fantasyGame.mmr', { n }) : t('fantasyGame.points', { n }));
  if (!season.has.fantasy) return <NotFoundScreen {...props} />;

  const guest = persona.key === 'guest';
  const openRound = rounds.find((r) => r.lock > now) ?? null;
  const asked = nav.query('round');
  const round = rounds.find((r) => r.key === asked) ?? openRound ?? rounds[rounds.length - 1] ?? null;
  const key = round?.key ?? 'first';
  const started = !!round && round.lock <= now;
  const editable = !guest && !started;
  const played = rounds.filter((r) => r.lock <= now);
  // A locked round the visitor never set in this browser shows the fixture's line-up for them.
  const lineOf = (k: string, locked: boolean): Lineup => kept[k] ?? (locked && persona.name ? entrantLineup(players, `me:${persona.name}`, rounds.find((r) => r.key === k) ?? k, pricing) : {});
  const line = guest ? {} : lineOf(key, !editable);
  const scores = round && started ? scoresOf(round) : null;
  const cost = costOf(line, byId, priceOf);
  const left = budget - cost;
  const total = (lines: (k: string) => Lineup) => played.reduce((s, r) => s + lineupPoints(lines(r.key), scoresOf(r)), 0);
  // A round that has not scored yet has no table of its own: the season's stands in.
  const shown = scores ? scope : 'season';
  const rows = [
    ...people.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, points: Math.round((shown === 'season' ? total((k) => entrantLineup(players, p.id, rounds.find((r) => r.key === k) ?? k, pricing)) : scores ? lineupPoints(entrantLineup(players, p.id, round ?? key, pricing), scores) : 0) * 10) / 10 })),
    ...(!guest && persona.name ? [{ id: 'me', name: persona.name, avatar: persona.avatar, me: true, points: Math.round((shown === 'season' ? total((k) => lineOf(k, true)) : scores ? lineupPoints(line, scores) : 0) * 10) / 10 }] : []),
  ];
  const w = round ? words(round.lock, season.zone) : null;
  const wide = size.w >= 1024;
  const choose = (p: Player) => {
    const on = line[role] === p.id;
    setKept({ ...kept, [key]: { ...line, [role]: on ? undefined : p.id } });
    setSaved(false);
    if (!on) { const next = ROLES.find((r) => r !== role && !line[r]); if (next) setRole(next); }
  };
  const under = <p className="text-center mt-2 text-[14px] tabular-nums" style={muted}>{[round?.label, w ? t(editable ? 'fantasyGame.lock' : 'fantasyGame.locked', { date: w.dateLong, time: w.time }) : null, pricing.mmr ? t('fantasyGame.budget', { n: budget }) : t('fantasyGame.budgetPoints', { n: budget })].filter(Boolean).join(' · ')}</p>;

  return (
    <Screen {...props} heading={t('places.fantasy')} under={under}>
      <div ref={box} className="mx-auto max-w-[1500px] pt-2">
        {rounds.length > 1 && (
          <nav className="flex gap-1 overflow-x-auto nav-noscroll mb-6" aria-label={t('fantasyGame.round')}>
            {rounds.map((r) => {
              const here = r.key === round?.key;
              return <button key={r.key} type="button" aria-pressed={here} onClick={() => nav.setQuery({ round: r.key })} className={cn('shrink-0 px-3 py-2 text-[13px] whitespace-nowrap border-b-2', here ? 'font-bold' : 'border-transparent hover:bg-[var(--wash)]')} style={{ borderColor: here ? 'var(--accent)' : undefined, color: here ? 'var(--ink-heading)' : r.lock > now ? 'var(--ink-muted)' : 'var(--ink)' }}>{r.label}</button>;
            })}
          </nav>
        )}
        <div className={cn('grid gap-x-14 gap-y-10', wide ? 'grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)]' : 'grid-cols-1')}>
          <section className="min-w-0">
            {guest || editable ? <Pitch text={t('fantasyGame.pitch')} join={guest ? t('fantasyGame.join') : undefined} after="fantasy" /> : null}
            {!guest && (
              <div className={cn(editable && 'mt-8')}>
                <Label right={scores ? t('fantasyGame.points', { n: lineupPoints(line, scores).toFixed(1) }) : t(left >= 0 ? 'fantasyGame.left' : 'fantasyGame.over', { n: Math.abs(left) })}>{t('fantasyGame.lineup')}</Label>
                {!Object.values(line).some(Boolean) && !editable ? <p className="py-3" style={muted}>{t('fantasyGame.empty')}</p> : (
                  <ul className="grid grid-cols-5 gap-2 sm:gap-5">
                    {ROLES.map((r) => {
                      const p = byId.get(line[r] ?? '') ?? null;
                      return <li key={r} className="min-w-0"><Slot role={r} player={p} price={p ? unit(priceOf(p)) : null} points={scores ? (p ? scores.get(p.id) ?? null : null) : undefined} on={editable && r === role} onClick={editable ? () => setRole(r) : undefined} /></li>;
                    })}
                  </ul>
                )}
                {editable && (
                  <>
                    <div className="mt-4 flex flex-wrap items-center justify-end gap-4">
                      <span className="mr-auto text-[14px] tabular-nums" style={{ color: left < 0 ? 'var(--ink-heading)' : 'var(--ink-muted)' }}>{unit(cost)} / {budget}</span>
                      <PrimaryButton disabled={saved || left < 0 || ROLES.some((r) => !line[r])} onClick={() => setSaved(true)}>{t(saved ? 'fantasyGame.saved' : 'fantasyGame.save')}</PrimaryButton>
                    </div>
                    <Label className="mt-8" right={`${pricing.mmr ? 'MMR' : t('fantasyGame.price')} · ${t('hub.perGame')}`}>{role}</Label>
                    <ul className={cn('grid gap-x-10', size.w >= 900 && 'grid-cols-2')}>
                      {players.filter((p) => p.role === role).sort((a, b) => priceOf(b) - priceOf(a)).map((p) => {
                        const on = line[role] === p.id;
                        const ok = on || left + (byId.get(line[role] ?? '') ? priceOf(byId.get(line[role]!)!) : 0) >= priceOf(p);
                        const s = scoreOf(season, p.id);
                        return (
                          <li key={`${p.teamId}-${p.id}`} style={{ borderBottom: '1px solid var(--line)' }}>
                            <button type="button" disabled={!ok} aria-pressed={on} onClick={() => choose(p)} className="w-full flex items-center gap-3 min-h-[52px] px-2 text-left hover:bg-[var(--wash)] disabled:opacity-40" style={on ? { background: 'var(--accent-wash)' } : undefined}>
                              <PlayerAvatar player={p} size={34} />
                              <span className="flex-1 min-w-0"><FitText text={p.name} max={15} min={10} className="font-semibold" /><span className="block text-[12px] leading-snug" style={muted}>{season.world.teamById.get(p.teamId)?.name}</span></span>
                              <span className="tabular-nums text-[14px] w-12 text-right" style={muted}>{s === null ? '' : s.toFixed(1)}</span>
                              <span className="w-16 text-right font-logik-extended-bold tabular-nums" style={{ color: 'var(--ink-heading)' }}>{priceOf(p) || '–'}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
              </div>
            )}
          </section>
          <div className="min-w-0">
            <div className="flex gap-5 mb-2 text-[13px]" role="radiogroup" aria-label={t('fantasyGame.table')}>
              {(scores ? ['round', 'season'] as const : ['season'] as const).map((s) => <button key={s} type="button" role="radio" aria-checked={shown === s} onClick={() => setScope(s)} className={cn('py-1 border-b-2', shown === s ? 'font-bold' : 'border-transparent')} style={{ borderColor: shown === s ? 'var(--accent)' : undefined, color: shown === s ? 'var(--ink-heading)' : 'var(--ink-muted)' }}>{s === 'round' ? round?.label ?? t('fantasyGame.round') : t('fantasyGame.season')}</button>)}
            </div>
            <Ranking title={t('fantasyGame.table')} right={t('fantasyGame.entrants', { n: rows.length })} rows={rows} />
          </div>
        </div>
      </div>
    </Screen>
  );
}
