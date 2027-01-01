'use client';

// Rekordy ("Galeria"): each record's hero stands whole on the page beside its number.

import { metric } from '../../domain/metrics';
import type { RecordOf, RecordsView } from '../../domain/views/records';
import { useStatistic, useStats, useWords, vars } from '../stats-context';
import { useChoice } from '../use-choice';
import { StatsPage } from '../kit/form';
import { Face, Fit, H, Muted, Stand, To, usePlaces, Words } from '../kit/parts';
import './records.css';

export function Records({ view }: { view: RecordsView }) {
  const t = useWords();
  const s = useStatistic();
  const [group, setGroup] = useChoice('kind', view[0].group, (v) => view.some((g) => g.group === v));
  const records = (view.find((g) => g.group === group) ?? view[0]).records;
  const cols = records.length > 6 ? 4 : records.length > 4 ? 3 : 2;
  return (
    <StatsPage>
      <Words label={t('statistics')} items={view.map((g) => [g.group, s(`group.${g.group}`)] as const)} on={group} pick={setGroup} className="pt-3" />
      <div key={group} className="recs" data-many={cols === 4 ? '' : undefined} style={vars({ '--cols': cols, '--lines': Math.ceil(records.length / cols) })}>
        {records.map((r, i) => <Record key={r.key} record={r} i={i} big={cols < 4} last={i >= records.length - cols} />)}
      </div>
    </StatsPage>
  );
}

function Record({ record: { key, best, next }, i, big, last }: { record: RecordOf; i: number; big: boolean; last: boolean }) {
  const t = useWords();
  const s = useStatistic();
  const at = usePlaces();
  const { person, club } = useStats();
  const show = metric(key).fmt;
  const rival = club(best.rival);
  return (
    <div className="rec" data-last={last ? '' : undefined}>
      <div className="rec-box">
        <span className="rec-hero"><Stand hero={best.hero} h="100%" i={i} big={big} /></span>
        <To to={at.match(best.match)} className="rec-who">
          <H>{s(`name.${key}`)}</H>
          <span className="rec-value"><Fit text={show(best.value)} max="1em" className="!text-[color:var(--mark)] !leading-none" /></span>
          <span className="rec-man">
            <Face person={person(best.player)} size="var(--face)" />
            <span className="flex-1 min-w-0"><Fit text={person(best.player)?.name ?? ''} max={20} min={10} className="stat-name" /><Muted className="rec-rival">{rival && t('rival', { team: rival.name })}</Muted></span>
          </span>
          <span className="rec-next">{next.map((c, k) => <span key={k} data-tip-title={person(c.player)?.name}><Face person={person(c.player)} size={22} />{show(c.value)}</span>)}</span>
        </To>
      </div>
    </div>
  );
}
