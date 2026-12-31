'use client';

// The draft itself: the ten in one low band, what to do now, and every hero to click.

import { heroName } from '@/features/stats';
import { Fit, useRoom } from '@/features/stats/view';
import { topHeroes } from '../domain/sheet';
import { useAdvice } from './advice-hooks';
import { Board } from './Board';
import { Ideas } from './Ideas';
import { COLOR, HeroPic, Nick, RoleGlyph, note, percent, useHeroNote, usePrepWords } from './pieces';
import { usePrep, type Side } from './prep-state';

/** The hero each player has already got. */
function useHeroOf() {
  const { view } = usePrep();
  return (player: string) => [...(view?.owner ?? [])].find(([, key]) => key === player)?.[0];
}

/** Who has already got a hero, and what the rest still have. */
function Heads() {
  const { us, them, draft, ready } = usePrep();
  const heroOf = useHeroOf();
  const heroNote = useHeroNote();
  const taken = new Set(draft.steps);
  const head = (side: Side, i: number) => {
    const [slot, pm] = [side.line[i], side.players[i]];
    const hero = heroOf(slot.key);
    const free = topHeroes(pm, 3 + taken.size).filter((h) => !taken.has(h)).slice(0, 3);
    return (
      <div key={slot.key} style={{ borderTop: `3px solid ${COLOR[side.key]}` }}>
        <span className="flex items-center gap-1.5"><RoleGlyph role={slot.role} className="pp-role-small" /><Nick slot={slot} max={14} min={8} style={{ color: 'var(--ink)' }} className="flex-1" /></span>
        {ready && <span className="flex gap-1.5 mt-1.5">{hero != null
          ? <span className="block w-full" {...heroNote(pm, hero)}><HeroPic hero={hero} width="min(100%, 100px)" /></span>
          : free.map((h) => <span key={h} className="block flex-1 text-center" {...heroNote(pm, h)}><HeroPic hero={h} /><span className="block text-[12px] tabular-nums mt-0.5 stat-muted">{percent(pm.like.get(h) ?? 0)}</span></span>)}</span>}
      </div>
    );
  };
  return <div className="pp-heads">{[them, us].map((side) => <div key={side.key}>{side.line.map((_, i) => head(side, i))}</div>)}</div>;
}

/** Both finished line-ups: who plays what, and how well. */
function Final({ h }: { h: number }) {
  const t = usePrepWords();
  const { us, them } = usePrep();
  const heroOf = useHeroOf();
  const height = Math.min(120, h / 5);
  return (
    <div className="grid grid-cols-2 gap-8">
      {[us, them].map((side) => (
        <div key={side.key} className="min-w-0">
          {side.line.map((slot, i) => {
            const hero = heroOf(slot.key);
            return (
              <div key={slot.key} className="pp-row flex items-center gap-3" style={{ height }}>
                {hero != null && <HeroPic hero={hero} width={`min(45%, ${Math.min(120, (height - 14) * 1.78)}px)`} />}
                <span className="flex-1 min-w-0"><Fit text={slot.name} max={18} min={7} style={{ color: COLOR[side.key] }} /><Fit text={hero != null ? heroName(hero) : '–'} max={13} min={7} font="text" style={{ color: 'var(--ink-muted)' }} /></span>
                {hero != null && <span className="tabular-nums font-bold" {...note(t('draft.strength'))}>{percent(side.players[i].strength(hero))}</span>}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function DraftView() {
  const t = usePrepWords();
  const [box, room] = useRoom<HTMLDivElement>();
  const advice = useAdvice(6);
  const h = (room?.h ?? 0) - 34;
  return (
    <div className="h-full flex flex-col gap-2">
      <Heads />
      <div ref={box} className="flex-1 min-h-0 flex gap-9 overflow-hidden">
        <div className="w-[32%] shrink-0">
          <b className="block h-[34px] pt-1.5">{advice && t(advice.done ? 'draft.lineups' : advice.ours ? (advice.pick ? 'draft.whatPick' : 'draft.whatBan') : advice.pick ? 'draft.theyPick' : 'draft.theyBan')}</b>
          {advice && room && (advice.done ? <Final h={h} /> : <Ideas advice={advice} h={h} />)}
        </div>
        {room && <Board w={room.w * 0.68 - 36} h={room.h} />}
      </div>
    </div>
  );
}
