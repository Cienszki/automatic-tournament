'use client';

// Ranking Elo ("Linie"): every team's rating through the season; two chosen ones stand out with their
// odds, and under them the results the ratings expected least.

import type { EloView } from '../../../domain/views/elo';
import { winProb } from '../../../domain/season';
import { mist } from '../../mist';
import { useStats, useWords } from '../../stats-context';
import { useChoice } from '../../use-choice';
import { Slim, StatsPage, Wide } from '../../kit/form';
import { Crest, Fit, H, percent, To, usePlaces, Versus } from '../../kit/parts';
import { EloChart } from './EloChart';

/** The chart's height in a window of 1920 px and on a phone. */
const [USUAL, SLIM] = [941, 480];

export function Elo({ view }: { view: EloView }) {
  const { clubs, club } = useStats();
  // In the address by their names, as everywhere: `?a=…&b=…`.
  const name = (id: string | undefined) => club(id)?.slug ?? id ?? '';
  const known = (v: string) => clubs.some((c) => name(c.id) === v);
  const [a, setA] = useChoice<string>('a', name(view.lines[0]?.team), known);
  const [b, setB] = useChoice<string>('b', name(view.lines[1]?.team), known);
  const line = (v: string) => view.lines.find((l) => name(l.team) === v) ?? view.lines[0];
  const [first, second] = [line(a), line(b)];
  // The earlier choice goes out.
  const pick = (id: string) => { if (id !== first.team && id !== second.team) mist(() => { setA(b); setB(name(id)); }); };
  const lit = [first.team, second.team];
  return (
    <StatsPage>
      <div className="elo">
        <Wide><EloChart view={view} lit={lit} pick={pick} usual={USUAL} /></Wide>
        <Slim><EloChart view={view} lit={lit} pick={pick} usual={SLIM} slim /></Slim>
        <div className="elo-side">
          <Odds a={first} b={second} />
          <Upsets list={view.upsets} />
        </div>
      </div>
    </StatsPage>
  );
}

function Odds({ a, b }: { a: EloView['lines'][number]; b: EloView['lines'][number] }) {
  const { club } = useStats();
  const share = winProb(a.rating, b.rating);
  const [one, two] = [club(a.team), club(b.team)];
  const tone = (color: string | undefined) => `color-mix(in srgb, ${color ?? 'var(--accent)'} var(--tone), #000)`;
  return (
    <div className="odds">
      <div className="odds-row"><Crest club={one} size="var(--crest)" /><span className="odds-shares font-logik-extended-bold"><span>{percent(share)}</span><span>{percent(1 - share)}</span></span><Crest club={two} size="var(--crest)" /></div>
      <div className="mt-3"><Versus a={share} h={7} left={tone(one?.color)} right={tone(two?.color)} /></div>
      <div className="odds-names"><span><Fit text={one?.name ?? ''} max={18} /></span><span className="text-right"><Fit text={two?.name ?? ''} max={18} /></span></div>
    </div>
  );
}

function Upsets({ list }: { list: EloView['upsets'] }) {
  const t = useWords();
  const at = usePlaces();
  const { club } = useStats();
  if (!list.length) return null;
  return (
    <div>
      <H className="mb-1">{t('elo.upsets')}</H>
      {list.map((u, i) => (
        <div key={i} className="stat-li upset">
          <To to={at.match(u.match)}>
            <Crest club={club(u.winner)} size={32} />
            <span className="flex-1 min-w-0"><Fit text={club(u.winner)?.name ?? ''} max={15} className="stat-name !text-[color:var(--ink)]" /><Fit text={t('elo.beat', { team: club(u.loser)?.name ?? '' })} max={13} min={8} className="stat-muted" /></span>
            <b className="stat-mark tabular-nums">{percent(u.chance)}</b>
          </To>
        </div>
      ))}
    </div>
  );
}
