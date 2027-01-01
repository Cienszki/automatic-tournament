'use client';

// Pokój draftu ("Kroki"): a draft told step by step; choose a step, see who is taken there.

import { useState } from 'react';
import type { DraftView } from '../../domain/views/heroes';
import { useStats, useWords, vars } from '../stats-context';
import { StatsPage, useFormOf } from '../kit/form';
import { Fit, HeroWide, Muted, percent, Stand } from '../kit/parts';
import { Rows } from '../kit/Rows';
import './draft.css';

export function Draft({ view }: { view: DraftView }) {
  const t = useWords();
  const [on, setOn] = useState(() => Math.max(0, view.steps.findIndex((s) => s.pick)));
  const step = view.steps[on];
  if (!step) return <StatsPage><p className="pt-10 stat-muted">{t('draft.none')}</p></StatsPage>;
  const strip = (first: boolean) => (
    <div className="draft-strip">
      {view.steps.map((s, i) => (
        <span key={i}>
          {s.first === first && (
            <button type="button" aria-pressed={i === on} data-pick={s.pick ? '' : undefined} onClick={() => setOn(i)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOn(i); }} aria-label={t(s.pick ? 'draft.pick' : 'draft.ban', { no: s.no })} data-tip={t(s.pick ? 'draft.pick' : 'draft.ban', { no: s.no })}>
              <HeroWide hero={s.heroes[0]?.[0] ?? 0} />
            </button>
          )}
        </span>
      ))}
    </div>
  );
  return (
    <StatsPage>
      <div className="draft-steps" style={vars({ '--n': view.steps.length })}><div>
        <div className="mb-1.5"><Muted>{t('draft.begin')}</Muted>{strip(true)}</div>
        {strip(false)}<Muted>{t('draft.answer')}</Muted>
      </div></div>
      <Step key={on} step={step} firstWins={view.firstWins} />
    </StatsPage>
  );
}

function Step({ step, firstWins }: { step: DraftView['steps'][number]; firstWins: number }) {
  const t = useWords();
  const { hero } = useStats();
  const { phone, h } = useFormOf();
  const [first, ...rest] = step.heroes;
  const rows = phone ? 6 : h === null ? 14 : Math.max(4, Math.floor((h - 390) / 42));
  return (
    <div className="draft-one stat-fresh">
      <Stand hero={first?.[0] ?? 0} h="var(--stage)" big />
      <div className="draft-word">
        <span className="draft-name"><Fit text={t(step.pick ? 'draft.pick' : 'draft.ban', { no: step.no })} max="1em" /></span>
        <Muted className="text-[16px]">{t(step.first ? 'draft.byBeginning' : 'draft.byAnswering')}</Muted>
        {first && <div className="mt-6"><Fit text={hero(first[0])} max={30} min={14} /><b className="draft-share font-logik-extended-bold">{percent(first[1] / step.total)}</b><Muted>{t('draft.ofDrafts')}</Muted></div>}
      </div>
      <div className="min-w-0">
        <Rows h="var(--row-h)" rows={rest.slice(0, rows).map(([id, n]) => ({ id: String(id), hero: id, value: `${n}×`, bar: n / (first?.[1] || 1), to: null }))} />
        <p className="mt-4">{t.rich('draft.firstWins', { share: percent(firstWins), b: (x) => <b className="stat-mark">{x}</b> })}</p>
      </div>
    </div>
  );
}
