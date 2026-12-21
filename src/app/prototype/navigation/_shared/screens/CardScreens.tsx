'use client';

// The card game: its landing for a guest, the lobby for a signed-in visitor, and the game itself
// without a frame, on cards made from this tournament's own players. The computer plays; no server.

import dynamic from 'next/dynamic';
import React, { useMemo, useState } from 'react';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { CardFace } from '@/components/card-lab/ui';
import { buildSeriesCards, byStrength, ROLE_KEYS, type GCard } from '@/lib/card-lab/cards';
import { autoDeck } from '@/features/cards/domain/v2/auto-deck';
import type { Level } from '@/features/cards/domain/v2/ai/levels';
import { DEFAULT_RULES } from '@/features/cards/domain/v2/rules';
import { cn } from '@/lib/utils';
import { useTournament } from '@/context/TournamentContext';
import { usePersona, useSeason } from '../context';
import { PlaceLink, useNav } from '../nav';
import { Empty, Label, Pane, PlayerAvatar, ScreenTitle, useBox } from '../pieces/basics';
import { PrimaryLink } from '../pieces/links';
import type { Season } from '../season/season';
import { t } from '../text';
import './games.css';
import { SignInButtons } from './AccountScreens';
import type { ScreenProps } from './Screen';

const cardsKept = new WeakMap<object, GCard[]>();
/** Every card of the season so far, each player's best, strongest first. */
function cardsOf(season: Season): GCard[] {
  if (!season.hasStats) return [];
  const hit = cardsKept.get(season.model);
  if (hit) return hit;
  const all = buildSeriesCards(season.model, season.format);
  const list = [...new Map([...all].sort((a, b) => byStrength(b, a)).map((c) => [c.pid, c])).values()].sort(byStrength);
  cardsKept.set(season.model, list);
  return list;
}

/** Two legal decks from different halves of the collection; null while there are too few cards. */
function decksOf(season: Season): [GCard[], GCard[]] | null {
  const cards = cardsOf(season);
  const half = (n: number) => ROLE_KEYS.flatMap((r) => cards.filter((c) => c.role === r).filter((_, i) => i % 2 === n));
  const mine = autoDeck(half(0), DEFAULT_RULES);
  const theirs = autoDeck(half(1), DEFAULT_RULES);
  return mine && theirs ? [[...mine].sort(byStrength), [...theirs].sort(byStrength)] : null;
}

function Wall({ cards }: { cards: GCard[] }) {
  const [ref, box] = useBox<HTMLDivElement>();
  const w = box.w < 500 ? 120 : 180;
  const cols = Math.max(1, Math.floor(box.w / (w + 14)));
  return (
    <div ref={ref} className="cards-wall absolute inset-0 overflow-hidden flex justify-center gap-3.5 opacity-75" aria-hidden>
      {box.w > 0 && Array.from({ length: cols }, (_, i) => {
        // Enough cards to run past the bottom of any window; the wall fades out there instead of ending.
        const mine = cards.filter((_, j) => j % cols === i);
        const rows = Math.max(8, Math.ceil(box.h / (w * 1.3)) + 2);
        return <div key={i} className={cn('flex flex-col gap-3.5 shrink-0', i % 2 ? '-mt-24' : '-mt-8')}>{Array.from({ length: rows }, (_, k) => mine[k % Math.max(1, mine.length)]).filter(Boolean).map((c, k) => <CardFace key={`${c.id}-${k}`} c={c} w={w} tip={false} />)}</div>;
      })}
    </div>
  );
}

function Landing({ cards }: { cards: GCard[] }) {
  const { tournament } = useTournament();
  const lines: [string, string][] = [[t('cards.collect'), '#fff'], [t('cards.build'), 'rgba(255,255,255,.6)'], [t('cards.win'), 'color-mix(in srgb, var(--accent) 78%, #fff)']];
  return (
    <div className="relative flex-1 min-h-[560px] flex flex-col overflow-hidden text-white" style={{ background: '#08090d' }}>
      <div className="absolute inset-y-0 right-0 w-full md:w-[64%] max-md:opacity-60"><Wall cards={cards} /></div>
      {/* Beside the words on a computer; under them on a phone, where the wall shows below. */}
      <div className="absolute inset-0 max-md:hidden" style={{ background: 'linear-gradient(90deg, #08090d 0%, rgba(8,9,13,.92) 38%, rgba(8,9,13,.6) 60%, rgba(8,9,13,.15))' }} />
      <div className="absolute inset-0 md:hidden" style={{ background: 'linear-gradient(180deg, rgba(8,9,13,.95) 0%, rgba(8,9,13,.82) 48%, rgba(8,9,13,.2) 100%)' }} />
      <div className="relative flex-1 site-gutter py-8 flex flex-col justify-center max-md:justify-start max-md:pt-10 gap-6 [&>*]:max-w-[780px]">
        <p className="text-[14px] text-white/65">{tournament?.name}</p>
        <h1 data-screen-title tabIndex={-1} className="font-logik-extended-bold uppercase leading-[0.9]" style={{ fontSize: 'clamp(40px, 8.5cqi, 116px)' }}>{lines.map(([text, color]) => <span key={text} className="block" style={{ color }}>{text}</span>)}</h1>
        <p className="text-base sm:text-lg text-white/80 max-w-[560px]">{t('cards.pitch')}</p>
        <SignInButtons after={{ kind: 'cards' }} />
      </div>
    </div>
  );
}

const LEVELS: Level[] = ['easy', 'medium', 'hard'];

function Lobby({ season, cards }: { season: Season; cards: GCard[] }) {
  const persona = usePersona();
  const [level, setLevel] = useState<Level>('medium');
  const [ref, box] = useBox<HTMLDivElement>();
  const decks = useMemo(() => decksOf(season), [season]);
  const deck = decks?.[0] ?? cards.slice(0, 20);
  const cols = box.w < 480 ? 3 : box.w < 760 ? 4 : box.w < 1100 ? 5 : 10;
  const w = Math.min(176, Math.floor((box.w - 10 * (cols - 1)) / cols));
  const rivals = season.players.filter((p) => p.avatar && p.name !== persona.name).slice(3, 6);
  const table = [{ name: persona.name ?? '', avatar: persona.avatar, w: 3, l: 0, points: 1047, me: true }, ...rivals.map((p, i) => ({ name: p.name, avatar: p.avatar, w: [1, 0, 0][i], l: [1, 1, 2][i], points: [1001, 979, 973][i], me: false }))];
  return (
    <div className="relative flex-1 site-gutter py-5 flex flex-col text-white" style={{ background: '#101014' }}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-4">
        <h1 data-screen-title tabIndex={-1} className="font-logik-extended-bold uppercase text-2xl">{t('cards.deck')}</h1>
        <span className="ml-auto text-[14px] tabular-nums text-white/75">{t('cards.collection', { n: Math.round(cards.length * 0.65), all: cards.length })}</span>
      </div>
      <div ref={ref} className="flex-1 flex flex-col justify-center">{box.w > 0 && <div className="flex flex-wrap justify-center gap-2.5">{deck.map((c) => <CardFace key={c.id} c={c} w={w} tip={false} />)}</div>}</div>
      <div className="mt-6 grid gap-x-12 gap-y-8 lg:grid-cols-[1fr_1fr_auto]">
        <div><Label color="color-mix(in srgb, var(--accent) 70%, #fff)">{t('cards.ranking')}</Label>
          <ol>{table.map((r, i) => <li key={r.name} className="flex items-center gap-3 py-2 border-b border-white/10" style={{ background: r.me ? 'color-mix(in srgb, var(--accent) 22%, transparent)' : undefined }}><span className="w-6 text-right tabular-nums">{i + 1}</span><PlayerAvatar player={{ name: r.name, avatar: r.avatar }} size={26} /><span className="flex-1 min-w-0 truncate">{r.name}</span><span className="tabular-nums text-white/60 text-[13px]">{r.w}–{r.l}</span><span className="w-12 text-right tabular-nums font-bold">{r.points}</span></li>)}</ol></div>
        <div><Label color="color-mix(in srgb, var(--accent) 70%, #fff)">{t('cards.duels')}</Label>
          <ul>{rivals.map((p, i) => <li key={p.id} className="flex items-center gap-3 py-2 border-b border-white/10"><span className="w-[3px] self-stretch" style={{ background: 'var(--win)' }} /><PlayerAvatar player={p} size={26} /><span className="flex-1 min-w-0 truncate">{p.name}</span><span className="tabular-nums font-bold">{['10:9', '11:7', '11:8'][i]}</span></li>)}</ul></div>
        <div className="lg:w-[280px] self-end">
          <div className="flex justify-center gap-5 mb-3" role="radiogroup" aria-label={t('cards.level')}>
            {LEVELS.map((l) => <button key={l} type="button" role="radio" aria-checked={l === level} onClick={() => setLevel(l)} className={cn('py-1.5 text-[15px] border-b-2', l === level ? 'font-bold border-[var(--accent)]' : 'border-transparent text-white/65')}>{t(`cards.levels.${l}`)}</button>)}
          </div>
          <PlaceLink to={{ kind: 'card-game' }} query={{ level }} aria-disabled={!decks} className="block w-full py-5 text-center font-logik-extended-bold uppercase text-2xl text-white hover:brightness-110" style={{ background: 'var(--accent)' }}>{t('cards.play')}</PlaceLink>
        </div>
      </div>
    </div>
  );
}

export function CardsScreen(_: ScreenProps) {
  const season = useSeason();
  const persona = usePersona();
  const cards = cardsOf(season);
  return (
    <TooltipPrimitive.Provider>
      {/* The window's height under the frame's bars, set on the pane (which is never zoomed), so the page always fills the screen. */}
      <Pane className="flex flex-col" style={{ minHeight: 'calc(100dvh - var(--v9-top, 0px) - var(--v9-bottom, 0px))' }}><div className="flex-1 min-h-0 flex flex-col overflow-y-auto overflow-x-hidden nav-scroll nav-in">
        {!cards.length ? <><ScreenTitle className="site-gutter pt-5">{t('places.cards')}</ScreenTitle><Empty>{t('cards.empty')}</Empty></> : persona.key === 'guest' ? <Landing cards={cards} /> : <Lobby season={season} cards={cards} />}
      </div></Pane>
    </TooltipPrimitive.Provider>
  );
}

const Game = dynamic(() => import('./CardGame'), { ssr: false });

/** The game: the whole window, no frame. Its own button leads back to the lobby. */
export function CardGameScreen() {
  const season = useSeason();
  const nav = useNav();
  const asked = nav.query('level');
  const level = LEVELS.find((l) => l === asked) ?? 'medium';
  const decks = useMemo(() => decksOf(season), [season]);
  const leave = () => nav.go({ kind: 'cards' });
  return (
    <div className="fixed inset-0 z-[60]" style={{ background: '#0b0c11' }}>
      <h1 data-screen-title tabIndex={-1} className="sr-only">{t('places.cards')}</h1>
      {decks ? <Game decks={decks} pool={cardsOf(season)} level={level} onExit={leave} /> : <div className="h-full grid place-items-center text-white"><div className="text-center"><p className="mb-4">{t('cards.empty')}</p><PrimaryLink to={{ kind: 'cards' }}>{t('common.back')}</PrimaryLink></div></div>}
    </div>
  );
}
