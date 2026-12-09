'use client';

// Transmisja's frame: the scene full-bleed, the bug, the lower third, the ticker, the running order.
// On Start the director plays the programme by itself; any input takes control. Elsewhere a place is
// a scene, and going deeper is a close-up with its own short order.

import { useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { useNav, useReducedMotion, useShortcuts } from '../../_shared/nav';
import { pathOf, samePlace, type Place } from '../../_shared/places';
import { PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
import { matchContext } from '../../_shared/screens/MatchScreen';
import { exists, neighbours, titleOf } from '../../_shared/season/resolve';
import { Bug, LowerThird, RunningOrder, Ticker, Wipe, type OrderHandle } from './chrome';
import { cuts, itemIndex, useLine, useRunningOrder } from './order';
import { TableScene, useProgramme } from './Programme';
import { MatchCloseUp, PlayerCloseUp, ScheduleScene, TEAM_VIEWS, TeamCloseUp, type TeamView } from './closeups';

const VIEW_KEY: Record<TeamView, string> = { lineup: 'roster', matches: 'matches', style: 'style' };
import { usePickerCorner } from '../../_shared/picker';

function useWidth(): number {
  const [w, setW] = useState(1280);
  useEffect(() => { const set = () => setW(window.innerWidth); set(); window.addEventListener('resize', set); return () => window.removeEventListener('resize', set); }, []);
  return w;
}

/** The director: which scene of the programme is on, and whether it plays by itself. */
function useDirector(count: number, onStart: boolean) {
  const nav = useNav();
  const reduced = useReducedMotion();
  const asked = nav.query('scene');
  const [index, setIndex] = useState(() => Math.max(0, Math.min(count - 1, Number(asked) || 0)));
  const [playing, setPlaying] = useState(asked === null);
  useEffect(() => { if (reduced) setPlaying(false); }, [reduced]);
  useEffect(() => { if (index >= count) setIndex(0); }, [count, index]);
  // A hidden tab does not play.
  const [visible, setVisible] = useState(true);
  useEffect(() => { const f = () => setVisible(!document.hidden); f(); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  const take = useCallback((i: number) => {
    const n = ((i % count) + count) % count;
    setPlaying(false);
    setIndex(n);
    nav.setQuery({ scene: String(n) });
  }, [count, nav]);
  return { index: Math.min(index, count - 1), playing: playing && onStart && visible && !reduced, setIndex, setPlaying, take, paused: !playing || reduced };
}

/** The lower third of a close-up: a team names itself; a player's names their team; a match its stage. */
function deepThird(season: ReturnType<typeof useSeason>, place: Place, line: string | null, view: string): { name: string; line: string | null; to: Place | null; key: string; badge: React.ReactNode } {
  if (place.kind === 'player') {
    const team = season.team(place.team);
    return { name: team?.name ?? titleOf(season, place), line: null, to: team?.place ?? null, key: pathOf(place), badge: team ? <TeamCrest team={team} size={34} /> : undefined };
  }
  if (place.kind === 'match') {
    const m = season.match(place.id);
    return { name: (m && matchContext(season, m)) || titleOf(season, place), line, to: null, key: pathOf(place), badge: undefined };
  }
  if (place.kind === 'team') return { name: view, line: null, to: null, key: `${pathOf(place)}:${view}`, badge: <CloseUpBadge place={place} /> };
  return { name: titleOf(season, place), line, to: null, key: pathOf(place), badge: undefined };
}

function CloseUpBadge({ place }: { place: Place }) {
  const season = useSeason();
  if (place.kind === 'team') return <TeamCrest team={season.team(place.id)} size={34} />;
  if (place.kind === 'player') return <PlayerAvatar player={season.player(place.team, place.id)} size={34} />;
  return null;
}

/** A place as a scene. Close-ups, the table and the schedule are composed for the whole frame; the others are their screens between the bug and the lower third. */
function SceneScreen({ place, view }: { place: Place; view: TeamView }) {
  switch (place.kind) {
    case 'team': return <TeamCloseUp key={place.id} id={place.id} view={view} />;
    case 'player': return <PlayerCloseUp key={place.id} teamId={place.team} id={place.id} />;
    case 'match': return <MatchCloseUp key={place.id} id={place.id} />;
    case 'tables': return <TableScene all />;
    case 'schedule': return <ScheduleScene unit={place.unit} />;
    case 'account': return <div className="tm-screen absolute"><PlaceScreen place={place} /></div>;
    default: return <div className="tm-screen absolute"><PlaceScreen place={place} title={false} /></div>;
  }
}

export function Frame() {
  const t = useTranslations('v6');
  const nav = useNav();
  const season = useSeason();
  const reduced = useReducedMotion();
  const w = useWidth();
  const phone = w < 700;
  usePickerCorner(phone ? 'top-right' : 'top-left', phone ? 8 : 12, phone ? 12 : 14);
  const { place } = nav;
  const asked = nav.query('view');
  const view: TeamView = TEAM_VIEWS.find((v) => v === asked) ?? 'lineup';
  const onStart = place.kind === 'start';
  const programme = useProgramme();
  const director = useDirector(programme.length, onStart);
  const scene = programme[director.index];
  const { blocks, flat } = useRunningOrder();
  const [order, setOrder] = useState(false);
  const orderRef = useRef<OrderHandle>(null);
  const area = useRef<HTMLDivElement>(null);
  const line = useLine(place);

  // The director's clock.
  useEffect(() => {
    if (!director.playing || !scene) return;
    const timer = window.setTimeout(() => director.setIndex((i) => (i + 1) % programme.length), scene.seconds * 1000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the clock restarts only when the scene or the play state changes
  }, [director.playing, director.index, scene?.id, programme.length]);

  // Any input in the frame takes control from the director.
  const takeControl = () => { if (onStart && director.playing) director.setPlaying(false); };

  const here = itemIndex(flat, place);
  const step = (dir: 1 | -1) => {
    if (onStart) { director.take(director.index + dir); return; }
    const sib = neighbours(season, place);
    const to = dir > 0 ? sib.next : sib.prev;
    if (to) { nav.go(to, { replace: true }); return; }
    const item = flat[(here + dir + flat.length) % flat.length];
    if (item) nav.go(item.place);
  };
  const sib = onStart ? null : neighbours(season, place);
  const stepLabel = (dir: 1 | -1) => {
    if (onStart) { const s = programme[(director.index + dir + programme.length) % programme.length]; return s?.name ?? ''; }
    const to = dir > 0 ? sib?.next : sib?.prev;
    if (to) return titleOf(season, to);
    return flat[(here + dir + flat.length) % flat.length]?.title ?? '';
  };

  const openOrder = (filter = false) => { setOrder(true); takeControl(); if (filter) requestAnimationFrame(() => orderRef.current?.focusFilter()); };
  useShortcuts([
    { keys: 'o', label: t('keys.order'), run: () => (order ? setOrder(false) : openOrder()) },
    { keys: '/', label: t('filter'), run: () => openOrder(true) },
    { keys: 'ArrowLeft', label: t('keys.prev'), run: () => step(-1) },
    { keys: 'ArrowRight', label: t('keys.next'), run: () => step(1) },
    { keys: ' ', label: t('keys.play'), run: () => { if (onStart) director.setPlaying(director.paused); } },
    ...cuts(flat).map((x, i) => ({ keys: String(i + 1), label: x.title, run: () => nav.go(x.place) })),
  ], [onStart, order, flat.length, director.index, director.paused, pathOf(place)]);

  // Escape cuts back up a level (the running order closes itself first).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || order) return;
      const el = e.target as HTMLElement;
      if (el?.closest('input, textarea, select')) return;
      if (nav.up()) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nav, order]);

  // After a cut the scene's name in the lower third takes the focus.
  useEffect(() => {
    if (nav.moves === 0) return;
    const f = requestAnimationFrame(() => document.querySelector<HTMLElement>('.tm-lt [data-screen-title]')?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(f);
  }, [nav.moves]);

  // Swipes on a phone: up and down through the programme.
  const touch = useRef<{ x: number; y: number } | null>(null);

  // Close-up: a team's and a player's own short order.
  const closeOrder = useMemo(() => {
    if (place.kind === 'player') {
      const team = season.team(place.team);
      return team?.players.map((p) => ({ key: p.id, label: <span className="flex items-center gap-2"><PlayerAvatar player={p} size={20} />{p.name}</span>, to: p.place, on: p.id === season.player(place.team, place.id)?.id })) ?? [];
    }
    if (place.kind === 'team') {
      return TEAM_VIEWS.map((v) => ({ key: v, label: t(`closeUp.${VIEW_KEY[v]}`), run: () => nav.setQuery({ view: v === 'lineup' ? null : v }), on: v === view }));
    }
    if (place.kind === 'match') {
      const m = season.match(place.id);
      return m ? [m.a, m.b].map((id) => season.team(id)).filter((x): x is NonNullable<typeof x> => !!x).map((x) => ({ key: x.id, label: <span className="flex items-center gap-2"><TeamCrest team={x} size={20} />{x.name}</span>, to: x.place })) : [];
    }
    return undefined;
  }, [place, season, t, view, nav]);

  const deep = place.kind === 'team' || place.kind === 'player' || place.kind === 'match';
  const third = deep ? deepThird(season, place, line, t(`closeUp.${VIEW_KEY[view]}`)) : null;
  const lt = onStart && scene
    ? { name: scene.name, line: scene.line, to: scene.to, key: `s:${scene.id}`, badge: undefined }
    : third ?? { name: titleOf(season, place), line, to: null, key: pathOf(place), badge: undefined };
  const cue = onStart ? `s:${scene?.id}:${director.index}` : pathOf(place);

  return (
    <div className={cn('tm fixed inset-0', phone && 'tm-phone', deep && 'tm-deep', place.kind === 'team' && 'tm-team')} onPointerDownCapture={takeControl} onWheelCapture={takeControl} onKeyDownCapture={(e) => { if (e.key !== ' ') takeControl(); }}
      onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
      onTouchEnd={(e) => {
        const s = touch.current; touch.current = null;
        if (!s || !onStart || order) return;
        const dx = e.changedTouches[0].clientX - s.x;
        const dy = e.changedTouches[0].clientY - s.y;
        if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx) * 1.5) director.take(director.index + (dy < 0 ? 1 : -1));
      }}>
      <main ref={area} key={cue} className={cn('tm-scene absolute inset-0', deep ? 'tm-closeup' : 'tm-cut')} aria-label={lt.name}>
        {onStart ? scene?.node : exists(season, place) ? <SceneScreen place={place} view={view} /> : <div className="tm-screen absolute"><PlaceScreen place={place} title={false} /></div>}
      </main>
      <div className="tm-top absolute z-[20]"><Bug compact={phone} /></div>
      <div className="tm-bottom absolute z-[20] inset-x-0 bottom-0 flex flex-col">
        <div className="tm-lt-row">
          <LowerThird name={lt.name} line={lt.line} badge={lt.badge} to={lt.to} sceneKey={lt.key} compact={phone}
            seconds={onStart && director.playing && scene ? scene.seconds : null}
            paused={onStart && !director.playing} onResume={() => director.setPlaying(true)} onPause={onStart && director.playing && !phone ? () => director.setPlaying(false) : undefined}
            order={onStart ? undefined : closeOrder}
            prev={phone ? null : { label: stepLabel(-1), run: () => step(-1) }} next={phone ? null : { label: stepLabel(1), run: () => step(1) }}
            onSwipe={(dir) => step(dir)}
            onOrder={() => openOrder()} />
        </div>
        <Ticker compact={phone} />
      </div>
      <Wipe cue={cue} />
      {order && (
        <>
          {!phone && <button type="button" aria-label={t('order')} className="tm-order-back fixed inset-0 z-[39] cursor-default" onClick={() => setOrder(false)} tabIndex={-1} />}
          <RunningOrder ref={orderRef} blocks={blocks} here={place} phone={phone} onClose={() => setOrder(false)} onPick={(p) => { setOrder(false); if (samePlace(p, place) && onStart) director.setPlaying(true); else nav.go(p); }} />
        </>
      )}
    </div>
  );
}
