'use client';

// Liderzy ("Podium"): one statistic, its three best as heroes on the page, the next ones beside them.

import { showAvg, metric, type MetricKey } from '../../domain/metrics';
import type { RankMode } from '../../domain/rank';
import { LEADER_GROUPS, LEADER_KEYS, LEADER_MODES, type LeadersView } from '../../domain/views/leaders';
import { useStatistic, useStats, useWords } from '../stats-context';
import { useChoice } from '../use-choice';
import { roleKey, ROLES } from '../kit/Fan';
import { Slim, StatsPage, useFormOf, Wide } from '../kit/form';
import { Fit, H, Words } from '../kit/parts';
import { Rows, usePager } from '../kit/Rows';
import { PodiumPlace } from './PodiumPlace';
import './podium.css';

const valueOf = (key: MetricKey, mode: RankMode, v: number) => (mode === 'avg' ? showAvg(key, v) : metric(key).fmt(v));
/** A row of the list and what stands around it, in pixels. */
const [ROW, AROUND, LONGEST] = [44, 84, 24];

export function Leaders({ view }: { view: LeadersView }) {
  const t = useWords();
  const s = useStatistic();
  const { person } = useStats();
  const [key, setKey] = useChoice<MetricKey>('stat', 'score', (v) => (LEADER_KEYS as readonly string[]).includes(v));
  const [mode, setMode] = useChoice<RankMode>('mode', 'avg', (v) => (LEADER_MODES as readonly string[]).includes(v));
  const [role, setRole] = useChoice<string>('position', '', (v) => ROLES.some((r) => roleKey(r) === v));
  const rows = (view.lists[key]?.[mode] ?? []).map(([i, value, hero]) => ({ id: view.people[i], value: valueOf(key, mode, value), hero }))
    .filter((r) => { const own = person(r.id)?.role; return !role || (own && roleKey(own) === role); });
  const named = (keys: readonly MetricKey[]) => keys.map((k) => [k, s(`name.${k}`)] as const);
  return (
    <StatsPage>
      <div className="lead">
        <Slim><Words label={t('statistics')} items={named(LEADER_KEYS)} on={key} pick={setKey} className="stat-scroll" /></Slim>
        <Wide>
          <div className="lead-stats">
            {LEADER_GROUPS.map(([group, keys]) => <div key={group}><H>{s(`group.${group}`)}</H><Words label={s(`group.${group}`)} items={named(keys)} on={key} pick={setKey} className="!gap-x-4 !gap-y-0" /></div>)}
          </div>
        </Wide>
        <div className="lead-stage">
          <div className="lead-head"><div className="lead-title"><Fit text={s(`name.${key}`)} max="var(--title)" min={16} /></div><Words label={t('counted')} items={LEADER_MODES.map((m) => [m, t(`mode.${m}`)] as const)} on={mode} pick={setMode} /></div>
          <div key={`${key}${mode}${role}`} className="pod">
            {[1, 0, 2].map((n) => { const r = rows[n]; return r ? <PodiumPlace key={r.id} person={r.id} hero={r.hero} value={r.value} first={n === 0} /> : <span key={n} className="pod-place" />; })}
          </div>
        </div>
        <Rest key={`${key}${mode}${role}`} {...{ rows: rows.slice(3), role, setRole }} />
      </div>
    </StatsPage>
  );
}

function Rest({ rows, role, setRole }: { rows: { id: string; value: string }[]; role: string; setRole: (role: string) => void }) {
  const t = useWords();
  const s = useStatistic();
  const { clubOf } = useStats();
  const { phone, h } = useFormOf();
  const per = phone ? 10 : h === null ? LONGEST : Math.max(6, Math.floor((h - AROUND) / ROW));
  const { rows: shown, from, pager } = usePager(rows, per);
  const roles = [['', t('anyPosition')], ...ROLES.map((r) => [roleKey(r) as string, s(`roleShort.${roleKey(r)}`)] as const)] as const;
  return (
    <div className="lead-rest">
      <Words label={t('positions')} items={roles} on={role} pick={setRole} className="!gap-x-3 text-[13px]" />
      <Rows className="mt-2 flex-1 content-start" h={40} rows={shown.map((r, i) => ({ id: r.id, place: from + i + 4, player: r.id, sub: clubOf(r.id)?.name, value: r.value }))} />
      {pager}
    </div>
  );
}
