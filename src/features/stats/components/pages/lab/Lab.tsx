'use client';

// Laboratorium ("Mapa"): any two statistics of the players, the teams or the heroes on a chart, or all of
// them as a table; beside the chart how strong the link is, and who the pointer is on.

import { useState } from 'react';
import { closestLine, LAB_KINDS, LAB_PAIRS, strengthOf, type LabKind } from '../../../domain/lab';
import { pctRank } from '../../../domain/rank';
import type { LabView } from '../../../domain/views/lab';
import { mist } from '../../mist';
import { useNumbers, useWords } from '../../stats-context';
import { useChoice } from '../../use-choice';
import { StatsPage } from '../../kit/form';
import { Fit, Muted, Stand, Words } from '../../kit/parts';
import { Chart } from './Chart';
import { Table } from './Table';
import { Token, useAxes, useThings, type Axis, type Thing } from './things';
import './lab.css';

export function Lab({ view }: { view: LabView }) {
  const t = useWords();
  const kinds = LAB_KINDS.filter((k) => view[k].length > 0);
  const [kind, setKind] = useChoice<LabKind>('of', kinds[0], (v) => (kinds as readonly string[]).includes(v));
  const [form, setForm] = useChoice<'chart' | 'table'>('as', 'chart', (v) => v === 'table');
  const [x, setX] = useChoice<string>('x', '', () => true);
  const [y, setY] = useChoice<string>('y', '', () => true);
  const axes = useAxes(kind);
  const things = useThings(kind, view[kind]);
  const [px, py] = LAB_PAIRS[kind][0];
  const axis = (key: string, usual: string): Axis => axes.find((a) => a.key === key) ?? axes.find((a) => a.key === usual) ?? axes[0];
  const [ax, ay] = [axis(x, px), axis(y, py)];
  const set = (nx: string, ny: string) => { setX(nx); setY(ny); };
  return (
    <StatsPage>
      <div className="lab-head">
        <Words label={t('lab.kinds')} items={kinds.map((k) => [k, t(`lab.kind.${k}`)] as const)} on={kind} pick={(k) => { set('', ''); setKind(k); }} />
        <Words label={t('lab.form')} items={[['chart', t('lab.chart')], ['table', t('lab.table')]] as const} on={form} pick={setForm} />
        {form === 'chart' && (
          <>
            <Choose label={t('lab.x')} value={ax.key} axes={axes} pick={(k) => set(k, ay.key)} /><Choose label={t('lab.y')} value={ay.key} axes={axes} pick={(k) => set(ax.key, k)} />
            <Words label={t('lab.pairs')} className="wide:ml-auto" items={LAB_PAIRS[kind].map(([a, b, word]) => [`${a}|${b}`, t(`lab.pair.${word}`)] as const)} on={`${ax.key}|${ay.key}`} pick={(v) => { const [a, b] = v.split('|'); set(a, b); }} />
          </>
        )}
      </div>
      {form === 'table' ? <Table key={kind} things={things} kind={kind} axes={axes} /> : <Studied key={`${kind}${ax.key}${ay.key}`} {...{ things, kind, ax, ay }} />}
    </StatsPage>
  );
}

function Choose({ label, value, axes, pick }: { label: string; value: string; axes: readonly Axis[]; pick: (key: string) => void }) {
  return <label className="lab-choose"><Muted>{label}</Muted><select value={value} onChange={(e) => { const { value: next } = e.target; mist(() => pick(next)); }}>{axes.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}</select></label>;
}

function Studied({ things, kind, ax, ay }: { things: readonly Thing[]; kind: LabKind; ax: Axis; ay: Axis }) {
  const t = useWords();
  const { decimals } = useNumbers();
  const [hot, setHot] = useState('');
  const value = (e: Thing, a: Axis) => e.values[a.i];
  const points = things.map((e) => ({ x: value(e, ax), y: value(e, ay) }));
  const { r } = closestLine(points);
  // It opens on who is highest on both axes together.
  const [xs, ys] = [points.map((p) => p.x), points.map((p) => p.y)];
  const high = (e: Thing) => pctRank(xs, value(e, ax)) + pctRank(ys, value(e, ay));
  const one = things.find((e) => e.id === hot) ?? things.reduce((a, b) => (high(b) > high(a) ? b : a));
  return (
    <div className="lab-study">
      <Chart {...{ things, kind, ax, ay, setHot }} hot={one.id} />
      <div className="lab-side">
        <div className="pt-2">
          <b className="lab-r font-logik-extended-bold">r = {decimals(r, 2).replace('-', '−')}</b>
          <span className="lab-strength">{t(`lab.strength.${strengthOf(r)}`)}{r < 0 && strengthOf(r) !== 'none' && t('lab.reversed')}</span>
          <Muted className="block text-[13px]">{t('lab.points', { n: things.length })}</Muted>
        </div>
        <div key={one.id}>
          <Stand hero={one.hero} h="var(--tall)" big />
          <span className="lab-who">{kind !== 'heroes' && <Token thing={one} kind={kind} size={60} />}<span className="flex-1 min-w-0"><Fit text={one.name} max={30} min={12} />{one.team && <Muted>{one.team}</Muted>}</span></span>
          {[ax, ay].map((a) => <span key={a.key} className="lab-value"><span>{a.label}<Muted>{a.unitText}</Muted></span><b className="font-logik-extended-bold">{a.show(value(one, a))}</b></span>)}
        </div>
      </div>
    </div>
  );
}
