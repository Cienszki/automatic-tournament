'use client';

// Kronika rekordów ("Schody"): every holder of a record on their own step, today's on the last.

import { useLocale, useTimeZone } from 'next-intl';
import { formatDay } from '@/platform/format/dates';
import { metric, type MetricKey } from '../../domain/metrics';
import type { ChronicleView, Feat } from '../../domain/views/records';
import { useStatistic, useStats, useWords, vars } from '../stats-context';
import { useChoice } from '../use-choice';
import { Slim, StatsPage, useFormOf, Wide } from '../kit/form';
import { Face, Fit, Stand, To, usePlaces, Words } from '../kit/parts';
import './chronicle.css';

/** How many steps a window of 1920 px has room for, until the page is measured. */
const USUAL = 8;

export function Chronicle({ view }: { view: ChronicleView[] }) {
  const t = useWords();
  const s = useStatistic();
  const [key, setKey] = useChoice<MetricKey>('record', view[0].key, (v) => view.some((c) => c.key === v));
  const holders = (view.find((c) => c.key === key) ?? view[0]).holders;
  return (
    <StatsPage>
      <Words label={t('statistics')} items={view.map((c) => [c.key, s(`name.${c.key}`)] as const)} on={key} pick={setKey} className="chron-words stat-scroll-slim" />
      <Stairs key={key} holders={holders} metricKey={key} />
    </StatsPage>
  );
}

function Stairs({ holders, metricKey }: { holders: Feat[]; metricKey: MetricKey }) {
  const { phone, w } = useFormOf();
  const steps = phone ? 4 : w === null ? USUAL : Math.max(5, Math.min(9, Math.floor((w - 340) / 158)));
  const shown = holders.slice(-steps);
  return <div className="chron" data-one={shown.length < 2 ? '' : undefined}>{shown.map((feat, i) => <Step key={i} {...{ feat, i, of: shown, metricKey }} />)}</div>;
}

const Team = ({ name, lines = 1 }: { name: string; lines?: 1 | 2 }) => <Fit text={name} max="1em" min={8} lines={lines} className="!text-white/80" />;

function Step({ feat, i, of, metricKey }: { feat: Feat; i: number; of: Feat[]; metricKey: MetricKey }) {
  const t = useWords();
  const at = usePlaces();
  const [locale, timeZone] = [useLocale(), useTimeZone() ?? 'Europe/Warsaw'];
  const { person, club, hero } = useStats();
  const last = i === of.length - 1;
  const team = club(feat.team)?.name ?? '';
  const [low, top] = [of[0].value, of[of.length - 1].value];
  const share = i / of.length;
  const style = vars({
    '--up': ((feat.value - low) / Math.max(1e-6, top - low)).toFixed(4), '--i': i,
    '--light': `${last ? 90 : 30 + share * 40}%`, '--dark': `${last ? 40 : 14 + share * 16}%`,
  });
  return (
    <To to={at.match(feat.match)} className="chron-step" data-last={last ? '' : undefined} style={style} data-tip-title={t('withAgainst', { hero: hero(feat.hero), team: club(feat.rival)?.name ?? '' })}>
      <Stand hero={feat.hero} h="var(--tall)" big={last} wide={1.12} i={i} />
      <span className="chron-stair stat-rise">
        <span className="chron-text">
          <span className="chron-value"><Fit text={metric(metricKey).fmt(feat.value)} max="1em" min={11} className="!text-white !leading-none" /></span>
          <span className="chron-face"><Face person={person(feat.player)} size="var(--face)" ring="rgba(255,255,255,.65)" large={last} /></span>
          <span className="chron-name"><Fit text={person(feat.player)?.name ?? ''} max="1em" min={6.5} className="stat-name !text-white" /></span>
          <span className="chron-team"><Wide><Team name={team} /></Wide><Slim><Team name={team} lines={last ? 1 : 2} /></Slim></span>
          <span className="chron-day">{formatDay(feat.at, 'short', { locale, timeZone })}</span>
        </span>
      </span>
    </To>
  );
}
