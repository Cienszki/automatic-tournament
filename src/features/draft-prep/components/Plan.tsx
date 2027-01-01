'use client';

// The whole expected draft in three columns: each phase of bans with the picks after it.

import { Fragment } from 'react';
import { heroName } from '@/features/stats';
import { Fit, useRoom } from '@/features/stats/view';
import type { PlanStep } from '@/lib/draft-prep/engine';
import { usePlan } from './advice-hooks';
import { HeroPic, note, percent, sideColor, usePlanNote, usePrepWords } from './pieces';

interface Phase { pick: boolean; steps: PlanStep[] }
function columnsOf(plan: Iterable<PlanStep>): Phase[][] {
  const phases: Phase[] = [];
  for (const x of [...plan].sort((a, b) => a.i - b.i)) {
    const last = phases[phases.length - 1];
    if (last?.pick === x.pick) last.steps.push(x); else phases.push({ pick: x.pick, steps: [x] });
  }
  const columns: Phase[][] = [];
  for (const phase of phases) { if (!phase.pick || !columns.length) columns.push([phase]); else columns[columns.length - 1].push(phase); }
  return columns;
}

function Step({ x, height }: { x: PlanStep; height: number }) {
  const t = usePrepWords();
  const planNote = usePlanNote();
  const ban = t(x.us ? 'plan.weBan' : 'plan.theyBan');
  const who = x.pick ? x.player?.p.name ?? t(x.us ? 'plan.we' : 'plan.they') : x.player ? t('plan.against', { who: ban, name: x.player.p.name }) : ban;
  return (
    <div className="pp-row flex items-center gap-3" style={{ height, boxShadow: `inset 3px 0 0 ${sideColor(x.us)}`, paddingLeft: 12 }} {...planNote(x)}>
      <HeroPic hero={x.hero} width={(height - 9) * 1.78} ban={!x.pick} />
      <span className="flex-1 min-w-0 leading-tight"><Fit text={heroName(x.hero)} max={16} style={{ color: 'var(--ink)' }} /><span className="block truncate text-[13px]" style={{ color: sideColor(x.us) }}>{who}</span></span>
      <span className="tabular-nums text-[13px] stat-muted">{x.p != null ? percent(x.p) : x.when != null && !x.pick && <span {...note(t('plan.late'))}>{percent(x.when)}</span>}</span>
    </div>
  );
}

export function PlanColumns() {
  const t = usePrepWords();
  const [box, room] = useRoom<HTMLDivElement>();
  const columns = columnsOf(usePlan('empty').values());
  const most = Math.max(1, ...columns.map((c) => c.reduce((n, p) => n + p.steps.length, 0)));
  const height = Math.min(66, ((room?.h ?? 0) - 70) / most);
  return (
    <div ref={box} className="h-full overflow-hidden grid grid-cols-3 content-start gap-x-12">
      {room && columns.map((column, k) => (
        <div key={k} className="min-w-0">
          {column.map((phase) => (
            <Fragment key={phase.steps[0].i}>
              <b className="block h-[34px] pt-3 text-[14px]">{t(phase.pick ? 'plan.picks' : 'plan.bans')} <span className="tabular-nums font-normal stat-muted">{phase.steps[0].i + 1}–{phase.steps[phase.steps.length - 1].i + 1}</span></b>
              {phase.steps.map((x) => <Step key={x.i} x={x} height={height} />)}
            </Fragment>
          ))}
        </div>
      ))}
    </div>
  );
}
