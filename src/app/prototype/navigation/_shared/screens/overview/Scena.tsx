'use client';

// Scena, the overview the owner chose: the live overview without its box. The topics stand on the left with their best
// number; the chosen one fills an open stage with a picture of its own; the list moves on by itself until
// somebody points at it. On a phone every topic is a stage of its own, one under another.

import { ChevronRight } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { PAGE_BY_ID, pageTitle } from '@/components/stats-hub/catalog';
import { useSeason } from '../../context';
import { PlaceLink, useReducedMotion } from '../../nav';
import { FitText, HeroIcon, useBox } from '../../pieces/basics';
import { Band } from './Band';
import type { Hub } from './data';
import { Crest, Face, heroName, HEAD, MUTED, statsPage } from './kit';
import { Rankingi } from './Ranking';
import { Druzyna, Liderzy, Rekordy, type StageProps } from './StagesPeople';
import { Bohaterowie, Elo, Osiagniecia } from './StagesRest';

export const TOPICS = ['rankingi', 'rekordy', 'liderzy', 'bohaterowie', 'druzyna-tygodnia', 'osiagniecia', 'elo'] as const;
export type Topic = (typeof TOPICS)[number];
const STAGES: Record<Topic, React.ComponentType<StageProps>> = { rankingi: Rankingi, rekordy: Rekordy, liderzy: Liderzy, bohaterowie: Bohaterowie, 'druzyna-tygodnia': Druzyna, osiagniecia: Osiagniecia, elo: Elo };
const NEXT_MS = 10000;

/** A topic's best number, whose it is (`of`: in what), and a face for it. */
export function bestOfTopic(id: Topic, hub: Hub, size = 44): { value: string; line: string; of?: string; face: React.ReactNode } {
  const { d } = hub;
  switch (id) {
    case 'rankingi': { const x = d.rankings.team; return { value: x?.value.toFixed(1) ?? '–', line: x?.team.name ?? '', face: <Crest x={x?.team} size={size} /> }; }
    case 'rekordy': { const r = hub.records[0]; return { value: r?.value ?? '–', line: r?.perf.player?.name ?? '', of: r?.label, face: <Face p={r?.perf.player} size={size} /> }; }
    case 'liderzy': { const s = hub.leaders[0]; return { value: s?.rows[0].value ?? '–', line: s?.rows[0].player.name ?? '', of: s?.label, face: <Face p={s?.rows[0].player} size={size} /> }; }
    case 'bohaterowie': { const h = d.heroes[0]; return { value: h ? `${h.contest}×` : '–', line: h ? heroName(h.heroId) : '', face: h ? <HeroIcon heroId={h.heroId} size={size} /> : null }; }
    case 'druzyna-tygodnia': { const b = [...(d.totw?.picks ?? [])].sort((x, y) => y.entry.avg - x.entry.avg)[0]; return { value: b?.entry.avg.toFixed(1) ?? '–', line: b?.entry.player.name ?? '', of: d.totw?.label, face: <Face p={b?.entry.player} size={size} /> }; }
    case 'osiagniecia': { const a = hub.rare[0]; return { value: `${d.achievements.lit}/${d.achievements.total}`, line: a?.holder.player.name ?? '', of: a?.state.a.name, face: <Face p={a?.holder.player} size={size} /> }; }
    case 'elo': { const e = d.elo[0]; return { value: e ? String(Math.round(e.rating)) : '–', line: e?.team.name ?? '', face: <Crest x={e?.team} size={size} /> }; }
  }
}

function Topics({ hub, on, held, pick, low }: { hub: Hub; low: boolean; on: number; held: boolean; pick: (i: number) => void }) {
  const season = useSeason();
  return (
    <ol className="h-full flex flex-col">
      {TOPICS.map((id, i) => {
        const b = bestOfTopic(id, hub);
        const here = i === on;
        return (
          <li key={id} className="ov-topic" data-on={here ? '' : undefined}>
            <PlaceLink to={statsPage(id)} onMouseEnter={() => pick(i)} onFocus={() => pick(i)}>
              <span className="w-11 h-11 grid place-items-center shrink-0">{b.face}</span>
              <span className="flex-1 min-w-0">
                <FitText text={pageTitle(PAGE_BY_ID.get(id)!, season.format)} max={low ? 13.5 : 17} min={10} className="font-logik-extended-bold" style={HEAD} />
                <span className="block text-[13px] leading-snug" style={MUTED}>{[low ? null : b.of, b.line].filter(Boolean).join(', ')}</span>
              </span>
              <span className={`font-logik-extended-bold tabular-nums shrink-0 ${low ? 'text-[18px]' : 'text-[22px]'}`} style={{ color: here ? 'var(--mark)' : 'var(--ink)' }}>{b.value}</span>
            </PlaceLink>
            {here && !held && <span key={on} aria-hidden className="ov-clock" style={{ animationDuration: `${NEXT_MS}ms` }} />}
          </li>
        );
      })}
    </ol>
  );
}

function Stage({ id, hub, held, phone, version }: { id: Topic; hub: Hub; held: boolean; phone?: boolean; version: number }) {
  const [ref, size] = useBox<HTMLDivElement>();
  const Body = STAGES[id];
  return <div ref={ref} className={phone ? 'relative' : 'relative h-full flex flex-col'}>{size.w > 0 && <Body hub={hub} size={size} held={held} phone={phone} version={version} />}</div>;
}

export function Scena({ hub, wide, w, h, version }: { hub: Hub; wide: boolean; w: number; h: number; version: number }) {
  const season = useSeason();
  const reduced = useReducedMotion();
  const [on, setOn] = useState(0);
  const [over, setOver] = useState<'list' | 'stage' | null>(null);
  const held = !!over || reduced;
  useEffect(() => {
    if (held || !wide) return;
    const timer = window.setTimeout(() => setOn((i) => (i + 1) % TOPICS.length), NEXT_MS);
    return () => window.clearTimeout(timer);
  }, [on, held, wide]);

  if (!wide) {
    return (
      <div className="flex flex-col gap-14 pt-6">
        {TOPICS.map((id) => (
          <section key={id} className="ov-phone">
            <PlaceLink to={statsPage(id)} className="flex items-center gap-2 mb-3"><h2 className="ov-phone-title flex-1 min-w-0">{pageTitle(PAGE_BY_ID.get(id)!, season.format)}</h2><ChevronRight className="w-5 h-5 shrink-0" style={{ color: 'var(--mark)' }} aria-hidden /></PlaceLink>
            <Stage id={id} hub={hub} held={false} phone version={version} />
          </section>
        ))}
        <Band hub={hub} phone />
      </div>
    );
  }
  const low = h < 760;
  return (
    <>
      <div className="flex-1 min-h-0 grid gap-x-12 pt-4 pb-4" style={{ gridTemplateColumns: 'clamp(272px, 21%, 340px) minmax(0, 1fr)' }}>
        <div onMouseEnter={() => setOver('list')} onMouseLeave={() => setOver(null)}><Topics hub={hub} on={on} held={held} pick={setOn} low={low} /></div>
        <section key={TOPICS[on]} aria-label={pageTitle(PAGE_BY_ID.get(TOPICS[on])!, season.format)} className="min-w-0 min-h-0" onMouseEnter={() => setOver('stage')} onMouseLeave={() => setOver(null)}>
          <Stage id={TOPICS[on]} hub={hub} held={over === 'stage'} version={version} />
        </section>
      </div>
      <Band hub={hub} low={low} w={w} />
    </>
  );
}
