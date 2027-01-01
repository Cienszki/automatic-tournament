'use client';

// The way into Przygotowanie do meczu: half a radar with three heroes as dark shapes, which its beam shows
// for a while. They are those the visitor's next opponent plays most; for anybody else those of the
// season's next match. The words speak of the tool, never of that one match: it is open for every pair.

import { ChevronRight } from 'lucide-react';
import type { Place } from '@/features/site';
import { useFrame } from '@/features/site/frame';
import { HeroFigure } from '@/ui/hero-figure';
import type { OverviewView } from '../../../domain/views/overview';
import { useStats, useWords, vars } from '../../stats-context';
import { To } from '../../kit/parts';
import { Big } from './pieces';

const point = (r: number, deg: number) => { const a = ((deg - 90) * Math.PI) / 180; return `${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`; };
const spokes = (n: number, from: (k: number) => number, to: number) => Array.from({ length: n }, (_, k) => `M${point(from(k), (k * 360) / n)}L${point(to, (k * 360) / n)}`);
const [CROSS, MARKS] = [spokes(12, () => 40, 93).join(''), spokes(72, (k) => (k % 6 ? 96.5 : 93), 99)];
const [FINE, STRONG] = [MARKS.filter((_, k) => k % 6).join(''), MARKS.filter((_, k) => !(k % 6)).join('')];

/** Left, middle, right: how far from the middle (in radii) each stands, and when the beam is at it. */
const SPOTS = [{ x: 0, at: 0.5 }, { x: -0.6, at: 0.17 }, { x: 0.6, at: 0.83 }] as const;
/** One turn of the beam, in seconds; it crosses the half that is seen in the first two thirds. */
const [TURN, SEEN] = [6, 4];

export function Radar({ radar, slim }: { radar: OverviewView['radar']; slim?: boolean }) {
  const t = useWords();
  const { visitor } = useFrame();
  const { club } = useStats();
  const mine = visitor.places.team;
  const own = mine ? radar.teams[mine.id] : undefined;
  const rival = club(own?.rival)?.slug;
  const to: Place = mine && rival ? { kind: 'prep', pair: [mine.slug, rival] } : { kind: 'prep' };
  return (
    <To to={to} aria-label={t('overview.prep.title')} className="radar group" data-slim={slim ? '' : undefined}>
      <span className="radar-words">
        {!slim && <span className="radar-title"><Big text={t('overview.prep.title')} lines={2} className="stat-name !text-[color:var(--ink-heading)]" /></span>}
        <span className="radar-line">{t('overview.prep.line')}</span>
        <span className="radar-go">{t('overview.prep.go')}<ChevronRight aria-hidden className="transition-transform group-hover:translate-x-0.5" /></span>
      </span>
      <span className="radar-view">
        <span className="radar-disc">
          <span className="radar-scope"><span className="radar-beam" /></span>
          <svg aria-hidden viewBox="0 0 200 200">
            <circle cx={100} cy={100} r={99.3} strokeOpacity={0.75} strokeWidth={1.5} /><circle cx={100} cy={100} r={40} strokeOpacity={0.28} /><circle cx={100} cy={100} r={70} strokeOpacity={0.28} />
            <path d={CROSS} strokeOpacity={0.22} /><path d={FINE} strokeOpacity={0.4} /><path d={STRONG} strokeOpacity={0.8} />
          </svg>
        </span>
      </span>
      {(own?.heroes ?? radar.guest).map((id, i) => (
        <span key={i} className="radar-hero" style={vars({ '--x': SPOTS[i].x })}>
          <span className="radar-dark"><HeroFigure heroId={id} width={640} wide={1.1} lazy /></span>
          <span className="radar-lit" style={{ animationDelay: `${(SPOTS[i].at * SEEN - TURN).toFixed(2)}s` }}><HeroFigure heroId={id} width={640} wide={1.1} lazy /></span>
        </span>
      ))}
    </To>
  );
}
