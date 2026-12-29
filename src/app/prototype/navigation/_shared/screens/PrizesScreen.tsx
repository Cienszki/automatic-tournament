'use client';

// Nagrody, made anew: the owner chose the fifth, Wyścig (2026-12-29), from five ideas (`&x-prizes=N`), each with its own way for the organizer
// to fill it (docs/overhaul/prototypes/navigation/PRIZES.md). Wiosenna shows its real prizes or an
// invented full pool (`&x-pool=2`); the other tournaments, which have none stored, the invented one.

import { ChevronLeft, ChevronRight, Ticket, Trophy } from 'lucide-react';
import React, { useState } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { cn } from '@/lib/utils';
import { useSeason } from '../context';
import { REAL, RICH, type Pic, type PlacePrizes, type PrizeItem, type PrizePool, type SpecialPrize } from '../fixtures/prizes';
import { teamColor } from '../fixtures/crests';
import { PlaceLink } from '../nav';
import { FitText, PlayerAvatar, TeamCrest } from '../pieces/basics';
import { useVariant } from '../picker';
import { finalOrder, runners, stillIn } from '../season/prizeRace';
import type { Team } from '../season/world';
import { t } from '../text';
import { Screen, type ScreenProps } from './Screen';
import './prizes.css';

const METAL = ['gold', 'silver', 'bronze'] as const;
const metalOf = (p: PlacePrizes) => METAL[p.from - 1] ?? 'plain';
const rank = (p: PlacePrizes) => (p.from === p.to ? `${p.from}` : `${p.from}–${p.to}`);
const placeName = (p: PlacePrizes) => (p.from === p.to ? `${p.from}. miejsce` : `Miejsca ${rank(p)}`);
const holders = (order: Team[], p: PlacePrizes) => order.slice(p.from - 1, p.to);

// eslint-disable-next-line @next/next/no-img-element
const Picture = ({ pic, className }: { pic: Pic; className?: string }) => <img src={`/prototype-prizes/${pic}.webp`} alt="" draggable={false} className={cn('pz-img', className)} />;
const Count = ({ item }: { item: PrizeItem }) => <>{item.n && <b>{item.n}× </b>}{item.name}</>;

function Holder({ team, size, name = true }: { team: Team; size: number; name?: boolean }) {
  return <PlaceLink to={team.place} className="pz-holder" aria-label={team.name}><TeamCrest team={team} size={size} />{name && <span>{team.name}</span>}</PlaceLink>;
}

// -- 1. Podium ---------------------------------------------------------------------------------------

function Podium({ pool, order }: { pool: PrizePool; order: Team[] }) {
  const steps = pool.places.slice(0, 3);
  return (
    <div className="pd" data-tall={pool.specials.length ? undefined : ''}>
      <ol className="pd-stage" data-n={steps.length}>
        {steps.map((p) => {
          const won = holders(order, p);
          return (
            <li key={p.from} className="pd-step" data-metal={metalOf(p)} data-place={p.from}>
              <div className="pd-top">
                {p.items.filter((x) => x.money).map((x) => <span key={x.name} className="pd-money font-logik-extended-bold">{x.name}</span>)}
                <span className="pd-things">{p.items.flatMap((x) => (x.pic ? [<Picture key={x.name} pic={x.pic} />] : []))}</span>
              </div>
              <div className="pd-block">
                <span className="pd-digit font-logik-extended-bold">{rank(p)}</span>
                {won.length > 0 && <span className="pd-won">{won.map((x) => <Holder key={x.id} team={x} size={p.from === 1 ? 52 : 40} />)}</span>}
                <ul>{p.items.filter((x) => !x.money).map((x) => <li key={x.name}><Count item={x} /></li>)}</ul>
              </div>
            </li>
          );
        })}
      </ol>
      {pool.specials.length > 0 && <Specials list={pool.specials} />}
    </div>
  );
}
function Specials({ list }: { list: SpecialPrize[] }) {
  return <ul className="pd-specials">{list.map((s) => <li key={s.name}>{s.item.pic && <Picture pic={s.item.pic} />}<span><b className="font-logik-extended-bold">{s.name}</b><span>{s.item.name}</span><small>{s.how}</small></span></li>)}</ul>;
}

// -- 2. Gablota --------------------------------------------------------------------------------------

function Showcase({ pool, order }: { pool: PrizePool; order: Team[] }) {
  const groups = [
    ...pool.places.map((p) => ({ key: rank(p), title: placeName(p), metal: metalOf(p) as string, how: null as string | null, items: p.items, won: holders(order, p) })),
    ...pool.specials.map((s) => ({ key: s.name, title: s.name, metal: 'plain', how: s.how, items: [s.item], won: [] as Team[] })),
  ];
  const all = groups.flatMap((g) => g.items.map((item) => ({ g, item })));
  const [at, setAt] = useState(0);
  const { g, item } = all[Math.min(at, all.length - 1)];
  const step = (d: number) => setAt((i) => (i + d + all.length) % all.length);
  return (
    <div className="gb" data-metal={g.metal}>
      <div className="gb-stage">
        <button type="button" onClick={() => step(-1)} aria-label="Poprzednia nagroda" className="gb-turn"><ChevronLeft /></button>
        <div key={at} className="gb-thing">{item.pic ? <Picture pic={item.pic} /> : <span className="gb-cash font-logik-extended-bold">{item.name}</span>}</div>
        <div key={`t${at}`} className="gb-text">
          <p className="gb-for font-logik-extended-bold">{g.title}</p>
          <h2 className="font-logik-extended-bold"><FitText text={item.money ? 'Nagroda pieniężna' : item.name} max={60} min={24} lines={2} /></h2>
          <p className="gb-note">{[item.n ? `${item.n} sztuk` : null, item.note, g.how].filter(Boolean).join(' · ')}</p>
          {g.won.length > 0 && <div className="gb-won">{g.won.map((x) => <Holder key={x.id} team={x} size={44} />)}</div>}
        </div>
        <button type="button" onClick={() => step(1)} aria-label="Następna nagroda" className="gb-turn"><ChevronRight /></button>
      </div>
      <div className="gb-strip nav-noscroll">
        {groups.map((x) => (
          <div key={x.key} className="gb-group" data-metal={x.metal}>
            <span className="gb-name">{x.title}</span>
            <span className="gb-thumbs">
              {x.items.map((i) => { const n = all.findIndex((y) => y.g === x && y.item === i); return <button key={i.name} type="button" aria-label={i.name} aria-pressed={n === at} onClick={() => setAt(n)}>{i.pic ? <Picture pic={i.pic} /> : <b className="font-logik-extended-bold">{i.name}</b>}</button>; })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// -- 3. Pasy -----------------------------------------------------------------------------------------

function Stripes({ pool, order }: { pool: PrizePool; order: Team[] }) {
  const [open, setOpen] = useState('1');
  const rows = [
    ...pool.places.map((p) => ({ key: rank(p), big: rank(p), title: placeName(p), how: null as string | null, metal: metalOf(p) as string, items: p.items, won: holders(order, p) })),
    ...pool.specials.map((s) => ({ key: s.name, big: null as string | null, title: s.name, how: s.how, metal: 'plain', items: [s.item], won: [] as Team[] })),
  ];
  return (
    <div className="ps">
      <div className="ps-row">
        {rows.map((r) => {
          const on = r.key === open;
          return (
            <section key={r.key} className="ps-stripe" data-metal={r.metal} data-on={on ? '' : undefined} onMouseEnter={() => setOpen(r.key)}>
              <button type="button" className="ps-hit" aria-expanded={on} aria-label={r.title} onClick={() => setOpen(r.key)} onFocus={() => setOpen(r.key)} />
              {r.big ? <span className="ps-big font-logik-extended-bold">{r.big}</span> : <span className="ps-side font-logik-extended-bold">{r.title}</span>}
              <div className="ps-body">
                {!r.big && <h2 className="font-logik-extended-bold">{r.title}</h2>}
                {r.how && <p>{r.how}</p>}
                {r.won.length > 0 && <div className="ps-won">{r.won.map((x) => <Holder key={x.id} team={x} size={56} />)}</div>}
                {r.items.filter((x) => x.money).map((x) => <span key={x.name} className="ps-money font-logik-extended-bold">{x.name}</span>)}
                <ul>{r.items.filter((x) => !x.money).map((x) => <li key={x.name}>{x.pic && <Picture pic={x.pic} />}<span><Count item={x} /></span></li>)}</ul>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

// -- 4. Plakat ---------------------------------------------------------------------------------------

/** The points an organizer has put on the picture: where, and what they say. */
interface Point { x: number; y: number; item: PrizeItem }
const at = (pool: PrizePool, place: number, spots: [number, number][]): Point[] => (pool.places[place]?.items ?? []).slice(0, spots.length).map((item, i) => ({ x: spots[i][0], y: spots[i][1], item }));

function Poster({ pool, order, real }: { pool: PrizePool; order: Team[]; real: boolean }) {
  const { tournament } = useTournament();
  const points = real ? [...at(pool, 0, [[20.5, 37], [42, 37], [63, 36], [82, 36]]), ...at(pool, 1, [[26, 83], [51, 83], [73, 82]])]
    : [...at(pool, 0, [[88, 27], [25, 74], [42, 80], [58, 80]]), { x: 79, y: 80, item: PAD_POINT }];
  const pins = real ? [[81, 7], [83, 54]] : [[50, 5]];
  return (
    <div className="pk">
      <div className="pk-art" data-real={real ? '' : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {real ? <img src={tournament?.prizesImageUrl} alt="Nagrody" className="pk-pic" /> : (
          <div className="pk-made">
            <span className="pk-pool font-logik-extended-bold">8500 zł</span>
            <span className="pk-word font-logik-extended-bold">w puli nagród</span>
            <Picture pic="mysz" className="pk-a" /><Picture pic="puzzle" className="pk-b" /><Picture pic="dyplom" className="pk-c" /><Picture pic="podkladka" className="pk-d" />
          </div>
        )}
        {points.map((p) => (
          <button key={`${p.x} ${p.y}`} type="button" className="pk-point" style={{ left: `${p.x}%`, top: `${p.y}%` }} aria-label={p.item.name}>
            <span className="pk-tip" data-low={p.y > 60 ? '' : undefined}><b><Count item={p.item} /></b>{p.item.note}</span>
          </button>
        ))}
        {order.length > 0 && pins.map(([x, y], i) => order[i] && <span key={i} className="pk-pin" style={{ left: `${x}%`, top: `${y}%` }}><Holder team={order[i]} size={34} /></span>)}
      </div>
    </div>
  );
}
const PAD_POINT = RICH.places[1].items[1];

// -- 5. Wyścig ---------------------------------------------------------------------------------------

function Race({ pool, order }: { pool: PrizePool; order: Team[] }) {
  const season = useSeason();
  const alive = season.drawn ? stillIn(season) : [];
  return (
    <ol className="wy">
      {pool.places.map((p) => {
        const won = holders(order, p);
        return (
          <li key={p.from} className="wy-row" data-metal={metalOf(p)}>
            <span className="wy-mark font-logik-extended-bold">{rank(p)}</span>
            <Prizes items={p.items} />
            <div className="wy-now">
              {won.length ? <div className="wy-won">{won.map((x) => <Holder key={x.id} team={x} size={54} />)}</div>
                : p.from === 1 && alive.length > 0 ? <><span className="wy-crests">{alive.slice(0, 16).map((x) => <PlaceLink key={x.id} to={x.place} title={x.name} style={{ '--c': teamColor(x) } as React.CSSProperties}><TeamCrest team={x} size={alive.length > 8 ? 34 : 46} /></PlaceLink>)}</span><small>{alive.length === 1 ? 'w grze została 1 drużyna' : `w grze: ${alive.length} z ${season.teams.length} drużyn`}</small></>
                  : <small>po finale</small>}
            </div>
          </li>
        );
      })}
      {pool.specials.map((s) => {
        const top = runners(season, s.rule);
        const Icon = s.rule === 'draw' ? Ticket : Trophy;
        return (
          <li key={s.name} className="wy-row">
            <span className="wy-mark"><Icon aria-hidden /></span>
            <Prizes items={[s.item]} title={s.name} how={s.how} />
            <div className="wy-now">
              {top.length ? <div className="wy-top">{top.map(({ player, value }, i) => <PlaceLink key={player.id} to={player.place} data-first={i ? undefined : ''}><PlayerAvatar player={player} size={i ? 30 : 48} /><span>{player.name}</span><b className="font-logik-extended-bold">{value}</b></PlaceLink>)}</div>
                : <small>po finale</small>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
function Prizes({ items, title, how }: { items: PrizeItem[]; title?: string; how?: string }) {
  const cash = items.find((x) => x.money);
  return (
    <div className="wy-prizes">
      <span className="wy-pics">{items.flatMap((x) => (x.pic ? [<Picture key={x.name} pic={x.pic} />] : []))}</span>
      <span className="wy-words">{(title || cash) && <b className="font-logik-extended-bold">{title ?? cash!.name}</b>}<span>{items.filter((x) => !x.money).map((x) => `${x.n ? `${x.n}× ` : ''}${x.name}`).join(', ')}</span>{how && <small>{how}</small>}</span>
    </div>
  );
}

// ----------------------------------------------------------------------------------------------------

const NAMES = ['Podium', 'Gablota', 'Pasy', 'Plakat', 'Wyścig'] as const;
function WithPool({ children }: { children: (n: number) => React.ReactNode }) { return <>{children(useVariant('pool', 'Pula nagród', ['Prawdziwa', 'Pełna, wymyślona']))}</>; }

export function PrizesScreen(props: ScreenProps) {
  const season = useSeason();
  const way = useVariant('prizes', 'Nagrody', NAMES, 5);
  const order = finalOrder(season);
  const draw = (real: boolean) => {
    const pool = real ? REAL : RICH;
    return way === 1 ? <Podium pool={pool} order={order} /> : way === 2 ? <Showcase pool={pool} order={order} /> : way === 3 ? <Stripes pool={pool} order={order} />
      : way === 4 ? <Poster pool={pool} order={order} real={real} /> : <Race pool={pool} order={order} />;
  };
  return (
    <Screen {...props} heading={null} scroll={false} fit gutter={false} className="!pb-0">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{t('places.prizes')}</h1>
      <div className="pz" data-way={way}>{season.world.slug === 'wiosenna' ? <WithPool>{(n) => draw(n === 1)}</WithPool> : draw(false)}</div>
    </Screen>
  );
}
