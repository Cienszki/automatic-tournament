'use client';

// Drużyna tygodnia or kolejki ("Pasy"): the best five of any part of the season, and who came next.

import type { BestOfPeriod } from '../../domain/views/team-of-the-week';
import { useNumbers, useStatistic, useWords } from '../stats-context';
import { useChoice } from '../use-choice';
import { usePeriods } from '../use-periods';
import { roleKey } from '../kit/Fan';
import { StatsPage } from '../kit/form';
import { H, Words } from '../kit/parts';
import { Rows } from '../kit/Rows';
import { Stripes } from '../Stripes';
import './team-of-the-week.css';

export function TeamOfTheWeek({ view }: { view: BestOfPeriod[] }) {
  const t = useWords();
  const s = useStatistic();
  const { one } = useNumbers();
  const words = usePeriods(view.map((p) => p.key));
  const [key, setKey] = useChoice('round', view[view.length - 1].key, (v) => view.some((p) => p.key === v));
  const period = view.find((p) => p.key === key) ?? view[view.length - 1];
  return (
    <StatsPage>
      <Words label={t('periods')} items={view.map((p) => [p.key, words(p.key).label] as const)} on={period.key} pick={setKey} className="pt-3 stat-scroll" />
      <div key={period.key} className="totw-five"><Stripes picks={period.positions} /></div>
      <div className="totw-next">
        {period.positions.map(({ role, next }) => (
          <div key={role} className="min-w-0">
            <H className="mb-1">{s(`role.${roleKey(role)}`)}</H>
            <Rows h={36} rows={next.map((e, i) => ({ id: e.player, place: i + 2, player: e.player, value: one(e.points) }))} />
          </div>
        ))}
      </div>
    </StatsPage>
  );
}
