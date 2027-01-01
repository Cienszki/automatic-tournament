'use client';

// The match line over everything: the way back, both teams (each a way to another one), when they play,
// the stand-ins and the help. Under it the five steps, with the next one always at the right end.

import { ArrowLeft, ArrowRight, ChevronDown, CircleHelp } from 'lucide-react';
import type { ReactNode } from 'react';
import { Crest, Fit, To, Words, mist, vars } from '@/features/stats/view';
import type { PrepTeam } from '../domain/context';
import { COLOR, note, usePrepWords } from './pieces';
import { Pop } from './Pop';
import { usePrep, usePrepSeason, type SideKey } from './prep-state';
import { Standins } from './SlotChange';

export function Back() {
  const t = usePrepWords();
  return <To to={{ kind: 'stats' }} className="pp-back" aria-label={t('back')}><ArrowLeft aria-hidden /><span>{t('back')}</span></To>;
}

function TeamList({ on, off, pick }: { on: string; off?: string; pick: (team: PrepTeam) => void }) {
  const { teams } = usePrepSeason();
  return (
    <div className="grid gap-x-4 min-[480px]:grid-cols-2">
      {teams.filter((x) => x.id !== off).map((x) => (
        <button key={x.id} type="button" className="pp-opt" aria-pressed={x.id === on} onClick={() => pick(x)}>
          <Crest club={x} size={28} /><span className="flex-1 min-w-0"><Fit text={x.name} max={15} style={{ color: 'var(--ink)' }} /></span><span className="tabular-nums text-[13px] stat-muted">{x.elo}</span>
        </button>
      ))}
    </div>
  );
}

/** One of the two teams; it opens the list of all. A pick opens that pair's own address. */
export function TeamButton({ side, slim }: { side: SideKey; slim?: boolean }) {
  const t = usePrepWords();
  const { us, them } = usePrep();
  const { teams, openPair } = usePrepSeason();
  const team = side === 'us' ? us.team : them.team;
  const pick = (next: PrepTeam) => {
    if (next.id === team.id) return;
    if (side === 'them') openPair(us.team, next, true);
    // The rival chosen as ours: the two change places.
    else openPair(next, next.id === them.team.id ? us.team : them.team, true);
  };
  return (
    <Pop width={520} title={t(side === 'us' ? 'changeMine' : 'changeRival')} label={team.name} className="pp-team" style={vars({ '--c': COLOR[side] })}
      button={<><Crest club={team} size={slim ? 34 : 42} />{slim ? <span className="pp-team-slim"><Fit text={team.name} max={17} min={8} style={{ color: COLOR[side] }} /></span> : <b className="font-logik-extended-bold" style={{ fontSize: Math.min(24, 360 / team.name.length) }}>{team.name}</b>}<ChevronDown aria-hidden /></>}>
      {(close) => <TeamList on={team.id} off={side === 'them' ? us.team.id : undefined} pick={(x) => { close(); if (teams.length) pick(x); }} />}
    </Pop>
  );
}

/** When the match is, and the ways to another one. */
export function MatchInfo({ className = '' }: { className?: string }) {
  const t = usePrepWords();
  const { us, them, match } = usePrep();
  const { captain, nextOf, team, openPair, openStart } = usePrepSeason();
  const ahead = nextOf(us.team.id);
  const near = ahead && team(ahead.a === us.team.id ? ahead.b : ahead.a);
  const own = captain?.rival && !(captain.team.id === us.team.id && captain.next?.id === match?.id) ? captain : null;
  return (
    <span className={`pp-match ${className}`}>
      <span className="stat-muted">{match ? `${match.when ?? t('noTime')}, ${t('bestOf', { n: match.bestOf })}` : t('notPlanned')}</span>
      <span className="flex gap-4">
        <button type="button" className="pp-link" onClick={openStart}>{t('otherMatch')}</button>
        {own ? <button type="button" className="pp-link" onClick={() => openPair(own.team, own.rival!)}>{t('nextMatch')}</button>
          : near && near.id !== them.team.id && <button type="button" className="pp-link" onClick={() => openPair(us.team, near)}>{t('nearestRival', { team: near.tag ?? near.name })}</button>}
      </span>
    </span>
  );
}

export function StartPick() {
  const t = usePrepWords();
  const { draft } = usePrep();
  return (
    <span {...note(t('starts.title'), t('starts.tip'))}>
      <Words label={t('starts.title')} items={[['us', t('starts.us')], ['them', t('starts.them')]]} on={draft.usFirst ? 'us' : 'them'} pick={(v) => draft.setUsFirst(v === 'us')} />
    </span>
  );
}

export function Head({ help }: { help: () => void }) {
  const t = usePrepWords();
  return (
    <header className="pp-head">
      <Back />
      <TeamButton side="us" /><span className="stat-muted">{t('versus')}</span><TeamButton side="them" />
      <MatchInfo />
      <span className="flex-1" />
      <Standins />
      <button type="button" onClick={help} className="stat-quiet" aria-label={t('help.open')} data-tip-title={t('help.open')}><CircleHelp aria-hidden /></button>
    </header>
  );
}

export const STEPS = ['players', 'drafts', 'plan', 'draft', 'sheet'] as const;
export type Step = (typeof STEPS)[number];
export const isStep = (value: string): value is Step => (STEPS as readonly string[]).includes(value);

/** The way through the preparation: bands that lean like the stripes; what is behind is tinted. */
export function Way({ at, go, children }: { at: Step; go: (step: Step) => void; children?: ReactNode }) {
  const t = usePrepWords();
  const now = STEPS.indexOf(at);
  const next = STEPS[now + 1];
  return (
    <nav aria-label={t('steps.label')} className="pp-way">
      <ol data-keep="">
        {STEPS.map((step, i) => <li key={step}><button type="button" aria-current={i === now ? 'step' : undefined} data-past={i < now ? '' : undefined} onClick={() => { if (i !== now) mist(() => go(step)); }}><span>{t(`steps.${step}`)}</span></button></li>)}
      </ol>
      {children}
      {next && <button type="button" className="stat-button pp-next" onClick={() => mist(() => go(next))}>{t('steps.next', { step: t(`steps.${next}`) })}<ArrowRight aria-hidden /></button>}
    </nav>
  );
}
