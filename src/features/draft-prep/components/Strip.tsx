'use client';

// The foot of every step: whose turn it is and the best ideas for it, the chance to win, and the 24
// steps of the draft, ours a little higher. Empty ones show what the plan expects there. The strip's
// boxes are the style sheet's, so they stand in the page's HTML.

import { Undo2 } from 'lucide-react';
import { heroName } from '@/features/stats';
import { Face, mist, vars } from '@/features/stats/view';
import { draftPhases, evaluate, type PlanStep } from '@/lib/draft-prep/engine';
import { useAdvice, usePlan, useThin } from './advice-hooks';
import { COLOR, HeroPic, Quiet, RoleGlyph, note, percent, sideColor, usePlanNote, usePrepWords } from './pieces';
import { Pop } from './Pop';
import { usePrep } from './prep-state';
import { useIdeaNote } from './Ideas';

/** A step already played: who plays that hero, and going back to this step. */
function Played({ i, hero, us, pick }: { i: number; hero: number; us: boolean; pick: boolean }) {
  const t = usePrepWords();
  const { draft, view, ...sides } = usePrep();
  const { line } = us ? sides.us : sides.them;
  const owner = view?.owner.get(hero);
  return (
    <span className="pp-at" data-pick={pick ? '' : undefined} {...note(t('drafts.move', { n: i + 1, pick: String(pick), hero: heroName(hero) }))}>
      <Pop width={270} className="pp-step" label={t('drafts.move', { n: i + 1, pick: String(pick), hero: heroName(hero) })} data={{ 'data-us': us ? '' : undefined }} style={vars({ '--c': sideColor(us) })} button={<HeroPic hero={hero} ban={!pick} />}>
        {(close) => <>
          {pick && <b className="block mb-1">{t('draft.whoPlays', { hero: heroName(hero) })}</b>}
          {pick && line.map((slot) => <button key={slot.key} type="button" className="pp-opt" aria-pressed={owner === slot.key} onClick={() => { close(); draft.setOwner(hero, slot.key); }}><Face person={slot} size={26} /><span className="flex-1 truncate">{slot.name}</span><RoleGlyph role={slot.role} /></button>)}
          <button type="button" className="pp-opt" onClick={() => { close(); draft.clearFrom(i); }}><Undo2 aria-hidden />{t('draft.backTo', { n: i + 1 })}</button>
        </>}
      </Pop>
    </span>
  );
}

function Strip({ plan }: { plan: Map<number, PlanStep> }) {
  const t = usePrepWords();
  const planNote = usePlanNote();
  const { order, draft } = usePrep();
  const next = draft.steps.indexOf(null);
  return (
    <div className="pp-strip">
      {order.map((step, i) => {
        const us = step.first === draft.usFirst;
        const hero = draft.steps[i];
        if (hero != null) return <Played key={i} i={i} hero={hero} us={us} pick={step.pick} />;
        const ghost = plan.get(i);
        return (
          <span key={i} className="pp-at" data-pick={step.pick ? '' : undefined} {...(ghost ? planNote(ghost) : note(t('draft.stepOf', { n: i + 1, pick: String(step.pick), us: String(us) })))}>
            <span className="pp-step" data-us={us ? '' : undefined} data-next={i === next ? '' : undefined} style={vars({ '--c': sideColor(us) })}>
              {ghost ? <span className="pp-ghost" data-ban={step.pick ? undefined : ''}><HeroPic hero={ghost.hero} /></span> : <span className="pp-empty">{t(step.pick ? 'draft.pick' : 'draft.ban')}</span>}
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** The chance to win with the draft as it stands. */
function Chance() {
  const t = usePrepWords();
  const { input, view } = usePrep();
  const thin = useThin();
  if (!input || !view) return <span className="pp-chance" />;
  const ours = evaluate(input, view).pUs;
  return (
    <span className="pp-chance" {...note(t('draft.chanceTitle'), t(thin ? 'draft.chanceThin' : 'draft.chanceTip'))}>
      <span className="flex items-end justify-between leading-none"><b className="font-logik-extended-bold tabular-nums" style={{ color: COLOR.us }}>{percent(ours)}</b><span className="text-[12.5px] stat-muted">{t(thin ? 'draft.thin' : 'draft.chance')}</span><b className="font-logik-extended-bold tabular-nums" style={{ color: COLOR.them }}>{percent(1 - ours)}</b></span>
      <span className="flex h-[5px] mt-1.5 gap-[3px]"><span style={{ width: `${ours * 100}%`, background: COLOR.us, transition: 'width 400ms' }} /><span className="flex-1" style={{ background: COLOR.them }} /></span>
    </span>
  );
}

function HowItWorks() {
  const t = usePrepWords();
  const { order } = usePrep();
  return (
    <Pop width={420} className="pp-link pp-how" button={t('draft.how')}>
      {() => <>
        <b className="block mb-1">{t('draft.mode')}</b>
        <p className="mb-3">{t('draft.modeText')}</p>
        {draftPhases(order).map((phase) => (
          <div key={phase.from} className="flex items-center gap-3 h-8">
            <span className="w-14 tabular-nums stat-muted">{phase.from + 1}–{phase.to + 1}</span>
            <b className="w-16">{t(phase.pick ? 'draft.picksCount' : 'draft.bansCount', { n: phase.seq.length })}</b>
            <span className="flex gap-1">{phase.seq.map((first, k) => <span key={k} className="pp-letter" style={vars({ '--c': sideColor(first) })}>{first ? 'A' : 'B'}</span>)}</span>
          </div>
        ))}
        <p className="mt-3 stat-muted">{t('draft.modeNote')}</p>
      </>}
    </Pop>
  );
}

/** `inDraft`: the ideas stand on the page itself, so the foot does not say them again. */
export function Foot({ inDraft, toDraft }: { inDraft: boolean; toDraft: () => void }) {
  const t = usePrepWords();
  const { draft } = usePrep();
  const advice = useAdvice(3);
  const plan = usePlan('now');
  const ideaNote = useIdeaNote();
  const empty = draft.steps.every((x) => x === null);
  return (
    <footer className="pp-tail">
      <div className="pp-now">
        <button type="button" className="pp-turn font-logik-extended-bold" style={{ color: !advice || advice.done ? 'var(--ink-title)' : sideColor(advice.ours) }} onClick={() => { if (!inDraft) mist(toDraft); }}>{!advice ? ' ' : advice.done ? t('draft.ready') : t('draft.step', { n: advice.step + 1, pick: String(advice.pick), us: String(advice.ours) })}</button>
        {!inDraft && advice?.ideas.map((x) => <button key={x.hero} type="button" className="pp-quick" {...ideaNote(x)} onClick={() => draft.push(x.hero, x.owner)}><HeroPic hero={x.hero} width={48} /><b>{heroName(x.hero)}</b>{x.chance !== undefined && <span className="tabular-nums stat-muted">{percent(x.chance)}</span>}</button>)}
        <Chance />
        <HowItWorks />
        <span className="flex items-center gap-5 shrink-0"><Quiet disabled={empty} onClick={draft.undo}><Undo2 aria-hidden />{t('draft.undo')}</Quiet><Quiet disabled={empty} onClick={() => mist(draft.reset)}>{t('draft.reset')}</Quiet></span>
      </div>
      <Strip plan={plan} />
    </footer>
  );
}
