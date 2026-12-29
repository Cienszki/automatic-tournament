'use client';

// The LAN qualifier as one chart (WP-83), fitted to the page: time runs left to right, one column per
// round; the seeded four and their final above, the Swiss field and its matches for places below; in
// each column the matches grouped by record ("1–0"). The whole chart fits the page at 1920×1080 and
// grows with the window; nothing scrolls sideways. A match that is not paired yet is drawn with quiet
// dashes. Where a team's qualifier ends is written beside its last match: LAN in the accent, a place greyed.
// A match under the pointer (or with the focus) draws where its two teams came from and where they go
// next, a winner's road in the accent and a loser's in grey, dashed where it is not played yet; the
// matches off those roads step back.

import React, { useMemo, useState } from 'react';
import type { FPMatch, FormatSim } from '@/components/format-preview/model';
import { matchState } from '@/components/format-preview/model';
import { useSeason } from '../context';
import { useBox } from '../pieces/basics';
import { dash } from '../pieces/GroupTable';
import { BOXES, BoxShape, edgeOf, MatchBox, rowMiddle, type BoxSide } from '../pieces/MatchBox';
import { useVariant } from '../picker';
import { words } from '../season/time';
import { t } from '../text';

type Band = 'top' | 'bottom';
interface Bucket { id: string; band: Band; col: number; rec: string; matches: FPMatch[]; tiebreak?: string[] }

const rec = (r: [number, number]) => dash(r[0], r[1]);
const bandOf = (stage: FPMatch['stage']): Band => (stage === 'A' || stage === 'F' ? 'top' : 'bottom');

/** Each match in its column and record group; the tiebreak box under the seeded four's last round. */
function bucketsOf(sim: FormatSim): { buckets: Bucket[]; cols: number } {
  const map = new Map<string, Bucket>();
  for (const m of sim.matches.filter((x) => x.stage !== 'L')) {
    const mixed = !!m.b && rec(m.recA) !== rec(m.recB);
    const r = mixed ? `${rec(m.recA)} / ${rec(m.recB)}` : rec(m.recA);
    const id = `${m.stage}-${m.round}-${r}`;
    const b = map.get(id) ?? { id, band: bandOf(m.stage), col: m.round, rec: r, matches: [] };
    b.matches.push(m);
    map.set(id, b);
  }
  const list = [...map.values()];
  const best = (x: Bucket) => x.rec.split(' ')[0].split('–').map(Number);
  list.sort((a, b) => a.col - b.col || best(b)[0] - best(a)[0] || best(a)[1] - best(b)[1] || Number(a.rec.includes('/')) - Number(b.rec.includes('/')));
  if (sim.tiebreak) list.push({ id: 'tiebreak', band: 'top', col: sim.tiebreak.round, rec: rec(sim.tiebreak.record), matches: [], tiebreak: sim.tiebreak.teams });
  return { buckets: list, cols: sim.totalRounds };
}

/** Sizes of the chart at zoom 1: a team's row, a record's heading, the gaps. */
const REC = 20;
const CARD_GAP = 6;
const BUCKET_GAP = 14;
const BAND_GAP = 30;
const HEAD = 26;
const LABEL = 20;
const NAME = 14;

const rowsOf = (b: Bucket) => (b.tiebreak ? b.tiebreak.length : b.matches.length * 2);
const heightOf = (b: Bucket, row: number) => REC + rowsOf(b) * row + (b.tiebreak ? 2 : b.matches.length * 3 + (b.matches.length - 1) * CARD_GAP);

function layout(buckets: Bucket[], cols: number, width: number, height: number) {
  const stack = (band: Band, col: number) => buckets.filter((b) => b.band === band && b.col === col);
  const stackH = (band: Band, col: number, row: number) => { const s = stack(band, col); return s.reduce((h, b) => h + heightOf(b, row), 0) + Math.max(0, s.length - 1) * BUCKET_GAP; };
  const bandH = (band: Band, row: number) => Math.max(0, ...Array.from({ length: cols }, (_, i) => stackH(band, i + 1, row)));
  const total = (row: number) => HEAD + LABEL + bandH('top', row) + BAND_GAP + LABEL + bandH('bottom', row);
  // The tallest rows that fit, between readable and comfortable.
  let row = 52;
  while (row > 24 && total(row) > height) row -= 1;
  const gap = Math.round(Math.max(20, Math.min(76, width * 0.03)));
  const card = Math.floor((width - (cols - 1) * gap) / cols);
  const topH = bandH('top', row);
  const yTop = HEAD + LABEL;
  const yBottom = yTop + topH + BAND_GAP + LABEL;
  const place = new Map<string, { x: number; y: number; h: number }>();
  for (const band of ['top', 'bottom'] as const) {
    const base = band === 'top' ? yTop : yBottom;
    const h = bandH(band, row);
    for (let c = 1; c <= cols; c++) {
      let y = base + (h - stackH(band, c, row)) / 2;
      for (const b of stack(band, c)) { place.set(b.id, { x: (c - 1) * (card + gap), y, h: heightOf(b, row) }); y += heightOf(b, row) + BUCKET_GAP; }
    }
  }
  return { row, gap, card, place, yTop, yBottom, height: Math.max(total(row), yBottom + bandH('bottom', row)) };
}

// -- The roads of a match ------------------------------------------------------------------------

const TIE = 'tiebreak';
type Tone = 'won' | 'lost' | 'open';
/** One team going from one match (or the tiebreak box) to its next. */
interface Move { team: string; from: string; to: string; tone: Tone; src?: FPMatch; dst?: FPMatch }

function movesOf(sim: FormatSim, after: number): Move[] {
  const byTeam = new Map<string, FPMatch[]>();
  for (const m of sim.matches.filter((x) => x.stage !== 'L').sort((a, b) => a.round - b.round)) for (const id of [m.a, m.b]) if (id) byTeam.set(id, [...(byTeam.get(id) ?? []), m]);
  const tb = sim.tiebreak;
  const out: Move[] = [];
  for (const [team, list] of byTeam) {
    list.slice(0, -1).forEach((m, i) => {
      const next = list[i + 1];
      const tone: Tone = matchState(m, after) !== 'played' ? 'open' : (m.a === team ? m.sa > m.sb : m.sb > m.sa) ? 'won' : 'lost';
      if (tb?.teams.includes(team) && m.round === tb.round) {
        out.push({ team, from: m.id, to: TIE, tone, src: m });
        out.push({ team, from: TIE, to: next.id, tone: tb.decided && after >= tb.round ? (tb.advanced.includes(team) ? 'won' : 'lost') : 'open', dst: next });
      } else out.push({ team, from: m.id, to: next.id, tone, src: m, dst: next });
    });
  }
  return out;
}

/** The lines of the match under the pointer, from the middle of a team's row to its row in the next match. */
function Roads({ moves, spot, after, gap, height }: { moves: Move[]; spot: (id: string, team: string | null) => { x: number; right: number; y: number } | null; after: number; gap: number; height: number }) {
  // Two lines into one hidden match would lie on one another: only the first is drawn.
  const drawn = new Set<string>();
  return (
    <svg className="sw-roads" aria-hidden width="100%" height={height}>
      {moves.map((mv) => {
        const known = !mv.dst || matchState(mv.dst, after) !== 'future' || !!mv.dst.known?.[mv.dst.a === mv.team ? 0 : 1];
        const a = spot(mv.from, mv.tone === 'open' ? null : mv.team);
        const b = spot(mv.to, known && mv.tone !== 'open' ? mv.team : null);
        if (!a || !b) return null;
        const key = `${a.x} ${a.y} ${b.x} ${b.y}`;
        if (drawn.has(key)) return null;
        drawn.add(key);
        const x1 = a.right;
        // The tiebreak box stands in the column of the matches that lead to it: the line turns back to its right edge.
        const back = b.x < x1;
        const x2 = back ? b.right : b.x;
        const c = back ? gap * 0.8 : b.x - x1 < gap * 2 ? (b.x - x1) / 2 : gap * 1.4;
        return (
          <g key={key} data-tone={mv.tone}>
            <path d={`M ${x1} ${a.y} C ${x1 + c} ${a.y}, ${back ? x2 + c : x2 - c} ${b.y}, ${x2} ${b.y}`} />
            <circle cx={x1} cy={a.y} r={3} /><circle cx={x2} cy={b.y} r={3} />
          </g>
        );
      })}
    </svg>
  );
}

type Hovers = { /** The match under the pointer, and the matches its roads touch. */ at?: (id: string | null) => void; near?: ReadonlySet<string> | null };
const hoversOf = (id: string, { at, near }: Hovers) => (at ? { onMouseEnter: () => at(id), onMouseLeave: () => at(null), onFocus: () => at(id), onBlur: () => at(null), away: !!near && !near.has(id) } : {});

function Card({ m, sim, after, row, ends, ...hovers }: Hovers & { m: FPMatch; sim: FormatSim; after: number; row: number; ends: Map<string, { text: string; lan: boolean }> }) {
  const season = useSeason();
  const st = matchState(m, after);
  const played = st === 'played';
  const aWon = m.sa > m.sb;
  const real = season.match(m.id);
  const live = real?.status === 'live';
  const side = (id: string | null, k: 0 | 1): BoxSide => {
    const shown = !!id && (st !== 'future' || !!m.known?.[k]);
    const won = played && (!m.b || (k === 0) === aWon);
    const team = shown ? season.team(id) ?? null : null;
    return {
      id, team, won, lost: played && !!m.b && !won, end: id && played ? ends.get(`${m.id}:${id}`) ?? null : null,
      score: played ? (k ? m.sb : m.sa) : live ? (real.a === id ? real.scoreA : real.scoreB) : null,
    };
  };
  const w = real && real.at !== null && st !== 'future' ? words(real.at, season.zone) : null;
  const bye: BoxSide = { id: null, open: <span className="mb-from italic">{t('standings.bye')}</span> };
  return (
    <MatchBox sides={[side(m.a, 0), m.b || st === 'future' ? side(m.b, 1) : bye]} row={row} font={NAME} live={live} day={w ? `${w.weekday} ${w.dateShort}` : undefined} time={w?.time}
      to={real && st !== 'future' ? real.place : null} tabIndex={hovers.at ? 0 : undefined} {...hoversOf(m.id, hovers)} />
  );
}

/** The teams level on record for the last Swiss places: the organizer decides who goes on. */
function Tiebreak({ sim, after, row, ...hovers }: Hovers & { sim: FormatSim; after: number; row: number }) {
  const season = useSeason();
  const tb = sim.tiebreak!;
  const reached = after >= tb.round;
  const sides = tb.teams.map((id): BoxSide => {
    const on = reached && tb.decided && tb.advanced.includes(id);
    return { id, team: reached ? season.team(id) ?? null : null, won: on, lost: reached && tb.decided && !on };
  });
  return <MatchBox sides={sides} row={row} font={NAME} gap={2 / Math.max(1, sides.length - 1)} {...hoversOf(TIE, hovers)} />;
}

export function SwissChart() {
  const season = useSeason();
  const [ref, box] = useBox<HTMLDivElement>();
  const shape = useVariant('box', 'Mecz w drabince', BOXES);
  const view = season.lan!;
  const { sim, after } = view;
  const { buckets, cols } = useMemo(() => bucketsOf(sim), [sim]);
  // Where each team's qualifier ends: beside its last match, once that is played and its place certain.
  const ends = useMemo(() => {
    const out = new Map<string, { text: string; lan: boolean }>();
    const last = new Map<string, FPMatch>();
    for (const m of [...sim.matches].filter((x) => x.stage !== 'L').sort((a, b) => a.round - b.round)) for (const id of [m.a, m.b]) if (id) last.set(id, m);
    for (const [id, m] of last) {
      const o = sim.outcome[id];
      if (!o || o.round > after || matchState(m, after) !== 'played') continue;
      const p = sim.placements.find((x) => x.teamId === id);
      out.set(`${m.id}:${id}`, { text: o.lan ? t('standings.lan') : `${p?.label ?? ''}.`, lan: o.lan });
    }
    return out;
  }, [sim, after]);
  // Drawn for a 1440 × 960 page and zoomed to the window, so a large screen gets a larger chart.
  const zoom = box.w ? Math.max(1, Math.min(box.w / 1440, box.h / 940, 2)) : 1;
  const w = box.w / zoom;
  const h = box.h / zoom;
  const L = useMemo(() => layout(buckets, cols, Math.max(w - 2, 700), Math.max(h, 520)), [buckets, cols, w, h]);
  const firstOf = (band: Band, stages: FPMatch['stage'][]) => {
    const rounds = sim.matches.filter((m) => stages.includes(m.stage)).map((m) => m.round);
    return rounds.length ? Math.min(...rounds) : null;
  };
  const labels = [
    { band: 'top' as Band, col: firstOf('top', ['A']), text: t('standings.seeded') },
    { band: 'top' as Band, col: firstOf('top', ['F']), text: t('standings.final') },
    { band: 'bottom' as Band, col: firstOf('bottom', ['B']), text: t('places.swiss') },
    { band: 'bottom' as Band, col: firstOf('bottom', ['P']), text: t('standings.places') },
  ].filter((x): x is { band: Band; col: number; text: string } => x.col !== null);
  const x = (col: number) => (col - 1) * (L.card + L.gap);
  const moves = useMemo(() => movesOf(sim, after), [sim, after]);
  const [at, setAt] = useState<string | null>(null);
  const roads = useMemo(() => {
    if (!at) return null;
    // A match not played yet shows only where its teams will go; who came to it is not known.
    const list = moves.filter((mv) => mv.from === at || (mv.to === at && mv.tone !== 'open'));
    return { list, near: new Set([at, ...list.flatMap((mv) => [mv.from, mv.to])]) };
  }, [at, moves]);
  /** A match's side, or the row of a team in it, in the chart. */
  const spot = (id: string, team: string | null) => {
    for (const b of buckets) {
      const p = L.place.get(b.id)!;
      if (b.tiebreak) { if (id === TIE) { const k = team ? b.tiebreak.indexOf(team) : -1; return { x: p.x, right: p.x + L.card, y: p.y + REC + 1 + (k < 0 ? (b.tiebreak.length * L.row) / 2 : (k + 0.5) * L.row) }; } continue; }
      const i = b.matches.findIndex((m) => m.id === id);
      if (i < 0) continue;
      const body = 2 * L.row + 3;
      const y = !team ? body / 2 : rowMiddle(shape, L.row, b.matches[i].a === team ? 0 : 1);
      const edge = edgeOf(shape, body, y / body);
      return { x: p.x + edge.left, right: p.x + L.card - edge.right, y: p.y + REC + i * (body + CARD_GAP) + y };
    }
    return null;
  };
  const bucket = (b: Bucket, row: number, hovers = false) => (
    <>
      <h3 className="flex items-baseline gap-2 font-logik-extended-bold tabular-nums text-[13px] leading-none" style={{ height: REC, color: 'var(--mark)' }}>
        {b.rec}{b.tiebreak && <span className="text-[10px] uppercase tracking-[0.12em]" style={{ color: 'var(--ink-heading)' }}>{t('standings.tiebreak')}</span>}
      </h3>
      {b.tiebreak ? <Tiebreak sim={sim} after={after} row={row} at={hovers ? setAt : undefined} near={roads?.near} />
        : <div className="flex flex-col" style={{ gap: CARD_GAP }}>{b.matches.map((m) => <Card key={m.id} m={m} sim={sim} after={after} row={row} ends={ends} at={hovers ? setAt : undefined} near={roads?.near} />)}</div>}
    </>
  );
  // A phone: the rounds one under another, each with its stages' record groups at full width.
  if (box.w > 0 && box.w < 900) {
    return (
      <BoxShape.Provider value={shape}><div ref={ref} className="h-full w-full overflow-y-auto nav-scroll px-2.5 pb-6">
        {Array.from({ length: cols }, (_, i) => i + 1).map((col) => (
          <section key={col} className="pt-4">
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.12em] pb-2 mb-3" style={{ color: col === after + 1 ? 'var(--ink-heading)' : 'var(--ink-muted)', borderBottom: '1px solid var(--line)' }}>{t('standings.round', { n: col })}</h2>
            {(['top', 'bottom'] as const).map((band) => {
              const list = buckets.filter((b) => b.col === col && b.band === band);
              if (!list.length) return null;
              const label = labels.find((l) => l.band === band && l.col === col);
              return (
                <div key={band} className="mb-4">
                  {label && <div className="font-logik-extended-bold uppercase text-[11px] tracking-[0.16em] mb-2" style={{ color: 'var(--ink-heading)' }}>{label.text}</div>}
                  <div className="grid gap-3 grid-cols-1 min-[560px]:grid-cols-2">{list.map((b) => <section key={b.id}>{bucket(b, 40)}</section>)}</div>
                </div>
              );
            })}
          </section>
        ))}
      </div></BoxShape.Provider>
    );
  }
  return (
    <BoxShape.Provider value={shape}><div ref={ref} className="h-full w-full br-clip">
      {box.w > 0 && (
        <div className="relative mx-auto" style={{ zoom, width: cols * L.card + (cols - 1) * L.gap, height: L.height }}>
          {Array.from({ length: cols }, (_, i) => (
            <div key={i} className="absolute top-0 text-[12px] font-semibold uppercase tracking-[0.12em]" style={{ left: x(i + 1), width: L.card, color: i + 1 === after + 1 ? 'var(--ink-heading)' : 'var(--ink-muted)' }}>{t('standings.round', { n: i + 1 })}</div>
          ))}
          {labels.map((l) => (
            <div key={l.text} className="absolute font-logik-extended-bold uppercase text-[11px] tracking-[0.16em]" style={{ left: x(l.col), top: (l.band === 'top' ? L.yTop : L.yBottom) - LABEL, color: 'var(--ink-heading)' }}>{l.text}</div>
          ))}
          {buckets.map((b) => {
            const p = L.place.get(b.id)!;
            return (
              <section key={b.id} className="absolute" style={{ left: p.x, top: p.y, width: L.card }}>{bucket(b, L.row, true)}</section>
            );
          })}
          {roads && <Roads moves={roads.list} spot={spot} after={after} gap={L.gap} height={L.height} />}
        </div>
      )}
    </div></BoxShape.Provider>
  );
}
