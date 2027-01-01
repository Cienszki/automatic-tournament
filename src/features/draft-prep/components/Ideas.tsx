'use client';

// What to do or to expect now, best first; a press plays it.

import { useFormatter } from 'next-intl';
import { heroName } from '@/features/stats';
import { Fit, vars } from '@/features/stats/view';
import type { Advice, Idea } from '../domain/advice';
import { say } from '../domain/advice';
import { HeroPic, note, percent, sideColor } from './pieces';
import { usePrep } from './prep-state';

/** What speaks for an idea of ours, with how much; for a guess of theirs, why. */
export function useIdeaNote() {
  const { number } = useFormatter();
  const points = (v: number) => `${v >= 0 ? '+' : '−'}${number(Math.abs(v * 100), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
  return (x: Idea) => note(heroName(x.hero), ...(x.parts ? x.parts.map((p) => `${say(p.label)}\t${points(p.v)}`) : [x.reason]));
}

export function Ideas({ advice, h }: { advice: Advice; h: number }) {
  const { draft } = usePrep();
  const ideaNote = useIdeaNote();
  const height = Math.min(92, h / Math.max(1, advice.ideas.length));
  return (
    <div style={vars({ '--c': sideColor(advice.ours) })}>
      {advice.ideas.map((x, k) => (
        <button key={x.hero} type="button" className="pp-idea" data-first={k ? undefined : ''} style={{ height }} {...ideaNote(x)} onClick={() => draft.push(x.hero, x.owner)}>
          <span className={!advice.pick && advice.ours ? 'saturate-50' : undefined}><HeroPic hero={x.hero} width={Math.min(126, (height - 10) * 1.78)} /></span>
          <span className="flex-1 min-w-0 leading-tight">
            <Fit text={heroName(x.hero)} max={height > 56 ? 19 : 16} min={10} style={{ color: 'var(--ink)' }} />
            <Fit text={`${x.who && !x.text.includes(x.who) ? `${x.who}: ` : ''}${x.text}`} max={13} min={9.5} lines={height > 44 ? 2 : 1} style={{ color: 'var(--ink-muted)' }} />
          </span>
          {x.chance !== undefined && <b className="font-logik-extended-bold tabular-nums text-[18px] pr-1">{percent(x.chance)}</b>}
          <i aria-hidden style={{ width: `${x.strength * 100}%` }} />
        </button>
      ))}
    </div>
  );
}
