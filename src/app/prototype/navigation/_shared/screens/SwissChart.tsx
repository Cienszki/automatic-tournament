'use client';

// The LAN qualifier as one chart (WP-83), fitted to the page: time runs left to right, one column per
// round; the seeded four and their final above, the Swiss field and its matches for places below; in
// each column the matches grouped by record ("1–0"). The whole chart fits the page at 1920×1080 and
// grows with the window; nothing scrolls sideways. A match that is not paired yet is drawn with quiet
// dashes. Where a team's qualifier ends is written beside its last match: LAN in the accent, a place greyed.

import React, { useMemo } from 'react';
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
  const gap = Math.round(Math.max(18, Math.min(44, width * 0.02)));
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
      {name ? <TeamCrest team={team ?? { name, logoUrl: null, tag: null }} size={Math.round(row * 0.62)} /> : <span aria-hidden className="shrink-0 rounded-sm" style={{ width: Math.round(row * 0.62), height: Math.round(row * 0.62), background: 'var(--wash)' }} />}
      <span className="flex-1 min-w-0">
        {name ? <FitText text={name} max={13} min={9.5} lines={2} className="font-semibold leading-tight" style={{ color }} /> : <span style={{ color: 'var(--ink-muted)' }}>–</span>}
      </span>
      {played && score !== undefined && <span className="font-logik-extended-bold tabular-nums text-[14px]" style={{ color: won ? 'var(--mark)' : 'var(--ink-muted)' }}>{score}</span>}
      {end && <span className="shrink-0 text-[9.5px] font-bold uppercase tracking-[0.1em]" style={{ color: end.lan ? 'var(--mark)' : 'var(--ink-muted)' }}>{end.text}</span>}
    </span>
  );
}

function Card({ m, sim, after, row, ends }: { m: FPMatch; sim: FormatSim; after: number; row: number; ends: Map<string, { text: string; lan: boolean }> }) {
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
  return real && st !== 'future'
    ? <PlaceLink to={real.place} className="block rounded-lg overflow-hidden hover:bg-[var(--wash)] focus-visible:ring-2 ring-[var(--accent)] outline-none" style={style}>{body}</PlaceLink>
    : <div className="rounded-lg overflow-hidden" style={style}>{body}</div>;
}

/** The teams level on record for the last Swiss places: the organizer decides who goes on. */
function Tiebreak({ sim, after, row }: { sim: FormatSim; after: number; row: number }) {
  const tb = sim.tiebreak!;
  const reached = after >= tb.round;
  return (
    <div className="rounded-lg overflow-hidden" style={{ border: '1px solid var(--line-strong)', background: 'color-mix(in srgb, var(--ink) 4%, transparent)' }}>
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
  const L = useMemo(() => layout(buckets, cols, Math.max(w, 700), Math.max(h, 520)), [buckets, cols, w, h]);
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
  const bucket = (b: Bucket, row: number) => (
    <>
      <h3 className="flex items-baseline gap-2 font-logik-extended-bold tabular-nums text-[13px] leading-none" style={{ height: REC, color: 'var(--mark)' }}>
        {b.rec}{b.tiebreak && <span className="text-[10px] uppercase tracking-[0.12em]" style={{ color: 'var(--ink-heading)' }}>{t('standings.tiebreak')}</span>}
      </h3>
      {b.tiebreak ? <Tiebreak sim={sim} after={after} row={row} />
        : <div className="flex flex-col" style={{ gap: CARD_GAP }}>{b.matches.map((m) => <Card key={m.id} m={m} sim={sim} after={after} row={row} ends={ends} />)}</div>}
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
              <section key={b.id} className="absolute" style={{ left: p.x, top: p.y, width: L.card }}>{bucket(b, L.row)}</section>
            );
          })}
        </div>
      )}
    </div>
  );
}
