// The ways out of a match's window to the matches played before and after it, across days and
// rounds: an arrow that keeps its place with the match's name beside it, and on a phone both under
// the match. The arrow keys follow the links of the head (`data-way`, MatchSheet.tsx).

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { hrefOf } from '@/features/site';
import { matchPlace } from '../../domain/match-place';
import type { MatchWindow } from '../../domain/match-window';
import type { SeasonMatch } from '../../domain/season';
import { matchContext, momentWords, sideWords, untilWords } from '../../domain/words';
import { MatchLink } from '../schedule/MatchLink';

type Way = 'prev' | 'next';
const ICONS = { prev: ChevronLeft, next: ChevronRight };

function WayLink({ w: { view }, m, way, foot }: { w: MatchWindow; m: SeasonMatch; way: Way; foot?: boolean }) {
  const t = useTranslations('match');
  const s = useTranslations('schedule');
  const r = useTranslations('rounds');
  const { season, steps, base } = view;
  const Icon = ICONS[way];
  const [a, b] = [sideWords({ t: s, r }, season, m, 'a').text, sideWords({ t: s, r }, season, m, 'b').text];
  const known = !!(m.a || m.b);
  const context = matchContext({ t: s, r }, season, m, steps);
  // Neither team known: the round says more than "Do ustalenia" twice.
  const teams = known ? `${a} – ${b}` : context;
  const when = m.at === null ? untilWords(s, m, season) : momentWords(m.at, season);
  return (
    <span className="mway" data-side={way} data-foot={foot ? '' : undefined} title={foot ? undefined : [known ? context : null, when].filter(Boolean).join(' · ')}>
      <MatchLink href={hrefOf(base, matchPlace(m))} label={t(way, { teams })} way={foot ? undefined : way}>
        <span className="mway-arrow"><Icon aria-hidden /></span>
        <span className="mway-text">{foot && known ? <><span>{a}</span><span>{b}</span></> : <span>{teams}</span>}{foot && <span className="mway-when">{when}</span>}</span>
      </MatchLink>
    </span>
  );
}

export function Ways({ w, foot }: { w: MatchWindow; foot?: boolean }) {
  return (
    <>
      {(['prev', 'next'] as const).map((way) => {
        const m = w[way];
        const Icon = ICONS[way];
        if (m) return <WayLink key={way} w={w} m={m} way={way} foot={foot} />;
        return foot ? <span key={way} /> : <span key={way} aria-hidden className="mway" data-side={way} data-none=""><span className="mway-arrow"><Icon /></span></span>;
      })}
    </>
  );
}
