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
import { PlaceLink } from '../nav';
import { FitText, TeamCrest, useBox } from '../pieces/basics';
import { dash } from '../pieces/GroupTable';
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
  const gap = Math.round(Math.max(20, Math.min(52, width * 0.026)));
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
function Roads({ moves, spot, after, gap, height }: { moves: Move[]; spot: (id: string, team: string | null) => { x: number; y: number; w: number } | null; after: number; gap: number; height: number }) {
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
        const x1 = a.x + a.w;
        // The tiebreak box stands in the column of the matches that lead to it: the line turns back to its right edge.
        const back = b.x < x1;
        const x2 = back ? b.x + b.w : b.x;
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

/** One team's row of a card: crest, name, score; where its qualifier ended, after its last match. */
function TeamRow({ id, sim, shown, played, won, lost, score, end, row }: {
  id: string | null; sim: FormatSim; shown: boolean; played: boolean; won: boolean; lost: boolean; score?: number; end?: { text: string; lan: boolean } | null; row: number;
}) {
  const season = useSeason();
  const team = id && shown ? season.team(id) ?? null : null;
  const name = team?.name ?? (id && shown ? sim.teams[id]?.name : null);
  const color = won ? 'var(--mark)' : 'var(--ink)';
  return (
    <span className="flex items-center gap-2 px-2 min-w-0" style={{ height: row, opacity: lost ? 0.45 : 1, background: won ? 'linear-gradient(to right, color-mix(in srgb, var(--accent) 14%, transparent), transparent)' : undefined }}>
      {name ? <TeamCrest team={team ?? { name, logoUrl: null, tag: null }} size={Math.round(row * 0.62)} /> : <span aria-hidden className="br-open" style={{ width: Math.round(row * 0.62), height: Math.round(row * 0.62) }} />}
      <span className="flex-1 min-w-0">
        {name ? <FitText text={name} max={13} min={9.5} lines={2} className="font-semibold leading-tight" style={{ color }} /> : <span className="sr-only">{t('match.teamsUnknown')}</span>}
      </span>
      {played && score !== undefined && <span className="font-logik-extended-bold tabular-nums text-[14px]" style={{ color: won ? 'var(--mark)' : 'var(--ink-muted)' }}>{score}</span>}
      {end && <span className="shrink-0 text-[9.5px] font-bold uppercase tracking-[0.1em]" style={{ color: end.lan ? 'var(--mark)' : 'var(--ink-muted)' }}>{end.text}</span>}
    </span>
  );
}

function Card({ m, sim, after, row, ends, at, near }: {
  /** The match under the pointer, and the matches its roads touch. */ at?: (id: string | null) => void; near?: ReadonlySet<string> | null; m: FPMatch; sim: FormatSim; after: number; row: number; ends: Map<string, { text: string; lan: boolean }> }) {
  const season = useSeason();
  const st = matchState(m, after);
  const played = st === 'played';
  const aWon = m.sa > m.sb;
  const shown = (side: 0 | 1) => st !== 'future' || !!m.known?.[side];
  const end = (id: string | null) => (id && played ? ends.get(`${m.id}:${id}`) ?? null : null);
  const real = season.match(m.id);
  const body = (
    <>
      <TeamRow id={m.a} sim={sim} shown={shown(0)} played={played} won={played && (!m.b || aWon)} lost={played && !!m.b && !aWon} score={m.sa} end={end(m.a)} row={row} />
      <span className="block h-px" style={{ background: 'var(--line)' }} />
      {m.b ? <TeamRow id={m.b} sim={sim} shown={shown(1)} played={played} won={played && !aWon} lost={played && aWon} score={m.sb} end={end(m.b)} row={row} />
        : <span className="flex items-center px-2 text-[11px] italic" style={{ height: row, color: 'var(--ink-muted)' }}>{t('standings.bye')}</span>}
    </>
  );
  const style: React.CSSProperties = { border: `1px solid ${real?.status === 'live' ? 'var(--live)' : st === 'next' ? 'var(--line-strong)' : 'var(--line)'}`, background: 'color-mix(in srgb, var(--ink) 4%, transparent)' };
  const roads = at ? { onMouseEnter: () => at(m.id), onMouseLeave: () => at(null), onFocus: () => at(m.id), onBlur: () => at(null), 'data-away': near && !near.has(m.id) ? '' : undefined } : {};
  return real && st !== 'future'
    ? <PlaceLink to={real.place} {...roads} className="sw-card block rounded-lg overflow-hidden hover:bg-[var(--wash)] focus-visible:ring-2 ring-[var(--accent)] outline-none" style={style}>{body}</PlaceLink>
    : <div {...roads} tabIndex={at ? 0 : undefined} className="sw-card rounded-lg overflow-hidden outline-none focus-visible:ring-2 ring-[var(--accent)]" style={style}>{body}</div>;
}

/** The teams level on record for the last Swiss places: the organizer decides who goes on. */
function Tiebreak({ sim, after, row, at, near }: { sim: FormatSim; after: number; row: number; at?: (id: string | null) => void; near?: ReadonlySet<string> | null }) {
  const tb = sim.tiebreak!;
  const reached = after >= tb.round;
  return (
    <div onMouseEnter={() => at?.(TIE)} onMouseLeave={() => at?.(null)} data-away={near && !near.has(TIE) ? '' : undefined} className="sw-card rounded-lg overflow-hidden" style={{ border: '1px solid var(--line-strong)', background: 'color-mix(in srgb, var(--ink) 4%, transparent)' }}>
      {tb.teams.map((id) => {
        const on = reached && tb.decided && tb.advanced.includes(id);
        return <TeamRow key={id} id={id} sim={sim} shown={reached} played={false} won={on} lost={reached && tb.decided && !on} row={row} />;
      })}
    </div>
  );
}

export function SwissChart() {
  const season = useSeason();
  const [ref, box] = useBox<HTMLDivElement>();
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
  const L = useMemo(() => layout(buckets, cols, Math.max(w - 12, 700), Math.max(h, 520)), [buckets, cols, w, h]);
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
      if (b.tiebreak) { if (id === TIE) { const k = team ? b.tiebreak.indexOf(team) : -1; return { x: p.x, w: L.card, y: p.y + REC + 1 + (k < 0 ? (b.tiebreak.length * L.row) / 2 : (k + 0.5) * L.row) }; } continue; }
      const i = b.matches.findIndex((m) => m.id === id);
      if (i < 0) continue;
      const top = p.y + REC + i * (2 * L.row + 3 + CARD_GAP) + 1;
      const m = b.matches[i];
      return { x: p.x, w: L.card, y: top + (!team ? L.row : m.a === team ? L.row / 2 : L.row * 1.5 + 1) };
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
      <div ref={ref} className="h-full w-full overflow-y-auto nav-scroll px-4 pb-6">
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
      </div>
    );
  }
  return (
    <div ref={ref} className="h-full w-full overflow-hidden px-1">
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
    </div>
  );
}
