'use client';

// Rankingi ("Scena"): one position at a time, its three best as heroes, everybody else beside them.

import { TEAMS, type RankingsList } from '../../domain/views/rankings';
import { useStatistic, useStats, useWords } from '../stats-context';
import { useChoice } from '../use-choice';
import { roleKey } from '../kit/Fan';
import { StatsPage } from '../kit/form';
import { Words } from '../kit/parts';
import { Rows } from '../kit/Rows';
import { PodiumPlace } from './PodiumPlace';
import './podium.css';

/** Everybody after the third stands in two columns once one would be too long. */
const ONE_COLUMN = 9;

export function Rankings({ lists }: { lists: RankingsList[] }) {
  const t = useWords();
  const s = useStatistic();
  const { person, clubOf } = useStats();
  const [key, setKey] = useChoice('position', lists[0].key, (v) => lists.some((l) => l.key === v));
  const list = lists.find((l) => l.key === key) ?? lists[0];
  const [rest, max] = [list.rows.slice(3), list.rows[0].points];
  const cols = rest.length > ONE_COLUMN ? 2 : 1;
  const teams = list.key === TEAMS;
  return (
    <StatsPage>
      <Words label={t('positions')} items={lists.map((l) => [l.key, l.key === TEAMS ? t('teams') : s(`role.${roleKey(l.key)}`)] as const)} on={list.key} pick={setKey} className="pt-4" />
      <div className="rk" data-cols={cols}>
        <div key={list.key} className="pod">
          {[1, 0, 2].map((n) => { const r = list.rows[n]; return r && <PodiumPlace key={r.id} {...(teams ? { team: r.id } : { person: r.id, hero: person(r.id)?.hero ?? 0 })} value={r.points.toFixed(1)} first={n === 0} />; })}
        </div>
        <Rows cols={cols} gap={28} h={`clamp(30px, (100cqh - 90px) / ${Math.max(1, Math.ceil(rest.length / cols))}, 56px)`} className="rk-rest"
          rows={rest.map((r, i) => ({ id: r.id, place: i + 4, ...(teams ? { team: r.id } : { player: r.id, sub: clubOf(r.id)?.name }), value: r.points.toFixed(1), bar: r.points / max }))} />
      </div>
    </StatsPage>
  );
}
