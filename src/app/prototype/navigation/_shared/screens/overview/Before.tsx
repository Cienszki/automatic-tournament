'use client';

// Statystyki before the first game (WP-91), in the overview's look: the all-time records as Scena's
// list and stage, a hero's figure with its huge number, and the previous edition along the bottom.
// Without an earlier edition the page keeps its empty note.

import React, { useEffect, useMemo, useState } from 'react';
import { ROLE_LABEL } from '@/features/stats/domain/season';
import { useSeason } from '../../context';
import { PAST, type PastRecord } from '../../fixtures/past';
import { useReducedMotion } from '../../nav';
import { FitText, PlayerAvatar, useBox } from '../../pieces/basics';
import { recordLabel } from '../../season/numbers';
import type { Season } from '../../season/season';
import { t } from '../../text';
import { Big, Figure, HEAD, heroName, MARK, MUTED, useWarmFigures } from './kit';

const NEXT_MS = 6000;
type Record_ = PastRecord & { edition: string };

/** The earlier editions of this organizer, newest first, with what they left behind. */
function earlier(season: Season) {
  const { editions } = season.world.bundle;
  const start = editions.find((e) => e.slug === season.world.slug)?.startsAt ?? Infinity;
  return editions.filter((e) => e.slug !== season.world.slug && (e.startsAt ?? Infinity) < start && PAST[e.slug]).sort((a, b) => (b.startsAt ?? 0) - (a.startsAt ?? 0)).map((e) => ({ edition: e, stats: PAST[e.slug] }));
}
type Past = ReturnType<typeof earlier>[number];

/** The best single game of each kind over every earlier edition. */
function allTime(past: Past[]): Record_[] {
  const by = new Map<string, Record_>();
  for (const p of past) for (const r of p.stats.records) { const was = by.get(r.key); if (!was || r.value > was.value) by.set(r.key, { ...r, edition: p.edition.name }); }
  return [...by.values()].slice(0, 9);
}

function Stage({ r, phone }: { r: Record_; phone?: boolean }) {
  const [ref, { w, h }] = useBox<HTMLDivElement>();
  return (
    <div ref={ref} className={phone ? 'relative' : 'relative h-full'} style={phone ? { height: 440 } : undefined}>
      {w > 0 && (
        <div key={r.key}>
          <div className="ov-side absolute" style={phone ? { right: -16, top: 0, width: '92%', height: 276 } : { right: '-5%', width: '58%', top: '-1%', bottom: 6 }}>
            <span className="ov-floor" style={{ left: '12%', right: '12%', bottom: -14, height: 40 }} />
            <Figure heroId={r.heroId} className="ov-shade" />
          </div>
          <div className="ov-up absolute left-0 flex flex-col justify-center" style={{ width: phone ? '100%' : '62%', top: phone ? 'auto' : 0, bottom: 0 }}>
            <Big text={recordLabel(r.key)} max={phone ? 24 : Math.min(42, h * 0.065)} min={14} />
            <Big text={r.text} max={phone ? 92 : Math.min(300, h * 0.4)} style={MARK} className="!leading-[0.95]" />
            <span className="mt-3 flex items-center gap-4" style={{ maxWidth: 560 }}>
              <PlayerAvatar player={r} size={phone ? 76 : Math.min(116, h * 0.18)} />
              <span className="min-w-0 flex-1"><Big text={r.name} max={phone ? 28 : 44} />{r.team && <span className="block text-[16px]">{r.team}</span>}<span className="block text-[15px]" style={MUTED}>{heroName(r.heroId)} · {r.edition}</span></span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

function Edition({ p, phone, low }: { p: Past; phone?: boolean; low?: boolean }) {
  const { edition, stats } = p;
  const best = Math.max(...stats.roles.map((r) => r.value));
  return (
    <section className={phone ? 'mt-12' : 'ov-band shrink-0 gap-x-10 items-center'} style={phone ? undefined : { height: low ? 150 : 178, gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 3.6fr)' }}>
      <div className="min-w-0">
        <p className="text-[14px]" style={MUTED}>{t('past.edition')}</p>
        <Big text={edition.name} max={34} lines={2} />
        <p className="text-[14px] mt-1">{t('common.games', { n: stats.games })}, {t('common.teams', { n: edition.teams })}</p>
        {edition.champion && <p className="text-[15px] font-bold" style={HEAD}>{t('past.champion', { team: edition.champion })}</p>}
      </div>
      <ul className={phone ? 'mt-6 grid gap-5' : 'grid grid-cols-5 gap-x-5'}>
        {stats.roles.map((r) => (
          <li key={r.role} className="min-w-0 flex items-center gap-3.5">
            <PlayerAvatar player={r} size={phone ? 72 : low ? 72 : 84} ring={r.value === best ? 'var(--mark)' : undefined} />
            <span className="min-w-0 flex-1"><span className="block text-[13px] leading-tight" style={MUTED}>{ROLE_LABEL[r.role ?? '']}</span><Big text={r.name} max={19} min={10} /><Big text={r.value.toFixed(1)} max={28} className="!leading-[1.05]" style={r.value === best ? MARK : undefined} /></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function StatsBefore({ fallback }: { fallback: React.ReactNode }) {
  const season = useSeason();
  const past = useMemo(() => earlier(season), [season]);
  const records = useMemo(() => allTime(past), [past]);
  const [ref, box] = useBox<HTMLDivElement>();
  const reduced = useReducedMotion();
  const [on, setOn] = useState(0);
  const [over, setOver] = useState(false);
  const wide = box.w >= 1024;
  const held = over || reduced || !wide;
  useWarmFigures(records.map((r) => r.heroId), 1080);
  useEffect(() => {
    if (held || !records.length) return;
    const timer = window.setTimeout(() => setOn((i) => (i + 1) % records.length), NEXT_MS);
    return () => window.clearTimeout(timer);
  }, [on, held, records.length]);
  if (!past.length) return <>{fallback}</>;
  const heading = <><h2><Big text={t('past.allTime')} max={wide ? 24 : 26} style={HEAD} /></h2><p className="text-[13px] mt-1 leading-snug" style={MUTED}>{t('stats.empty')}</p></>;
  const list = (
    <ol className={wide ? 'flex-1 min-h-0 flex flex-col mt-2' : 'mt-4'}>
      {records.map((r, i) => (
        <li key={r.key} className="ov-topic" data-on={i === on ? '' : undefined} style={{ minHeight: 40 }}>
          <button type="button" aria-pressed={i === on} onClick={() => setOn(i)} onMouseEnter={() => setOn(i)} className="ov-topic-button">
            <span className="flex-1 min-w-0"><FitText text={recordLabel(r.key)} max={15} min={10} className="font-bold" /></span>
            <span className="font-logik-extended-bold tabular-nums text-[21px] shrink-0" style={{ color: i === on ? 'var(--mark)' : 'var(--ink)' }}>{r.text}</span>
          </button>
          {i === on && !held && <span key={on} aria-hidden className="ov-clock" style={{ animationDuration: `${NEXT_MS}ms` }} />}
        </li>
      ))}
    </ol>
  );
  return (
    <div ref={ref} className="ov">
      {box.w > 0 && (wide ? (
        <>
          <div className="flex-1 min-h-0 grid gap-x-14 pt-5 pb-4" style={{ gridTemplateColumns: 'clamp(272px, 21%, 340px) minmax(0, 1fr)' }} onMouseEnter={() => setOver(true)} onMouseLeave={() => setOver(false)}>
            <div className="min-h-0 flex flex-col">{heading}{list}</div>
            <Stage r={records[on]} />
          </div>
          <Edition p={past[0]} low={box.h < 760} />
        </>
      ) : <div className="pt-5">{heading}<div className="mt-3"><Stage r={records[on]} phone /></div>{list}<Edition p={past[0]} phone /></div>)}
    </div>
  );
}
