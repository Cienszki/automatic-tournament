'use client';

// Etap turnieju on Start: a full-width part of the page. The stages in order with their dates and
// the current one marked; under them what matters now in this format.

import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { cn } from '@/lib/utils';
import { usePersona, useSeason } from '../../_shared/context';
import { TeamCrest } from '../../_shared/pieces/basics';
import { MatchRow } from '../../_shared/pieces/matches';
import type { Season, TableRow } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import type { Team } from '../../_shared/season/world';
import './start.css';
import { Area } from './start/Bands';
import { nowOf, stepsOf, type Now, type Step } from './stages';

function datesOf(season: Season, s: Step): string {
  const a = words(s.start, season.zone);
  const b = words(s.end, season.zone);
  if (s.kind === 'draw' || s.kind === 'final' || a.date === b.date) return a.dateShort;
  return a.month === b.month ? `${a.day}–${b.dateShort}` : `${a.dateShort} – ${b.dateShort}`;
}

function Steps({ steps }: { steps: Step[] }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const name = (s: Step) => (s.kind === 'registration' ? t('stage.registration') : s.kind === 'draw' ? t('stage.draw') : s.kind === 'final' ? t('stage.final') : s.rounds ? t('stage.swiss', { name: 'Swiss', n: s.rounds }) : s.name);
  return (
    <ol className="v9-steps">
      {steps.map((s) => (
        <li key={s.id} data-state={s.state} className="v9-step" aria-current={s.state === 'now' ? 'step' : undefined}>
          <span aria-hidden className="v9-step-dot grid place-items-center">{s.state === 'done' && <Check className="w-2.5 h-2.5" />}</span>
          <span className="v9-step-name font-logik-extended-bold uppercase text-[13px] tracking-[0.06em] leading-tight">{name(s)}</span>
          <span className="v9-step-when text-[12.5px] tabular-nums whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>{datesOf(season, s)}{s.state === 'now' && <span className="ml-2 font-semibold" style={{ color: 'var(--mark)' }}>{t('stage.now')}</span>}</span>
        </li>
      ))}
    </ol>
  );
}

// -- One table, short ------------------------------------------------------------------------------

interface Line { team: Team; place: number; record: string; points: number | null }

/** One short table: the visitor's own group, otherwise the first; of a Swiss, the top by record. Six rows at most. */
function tableOf(now: Extract<Now, { kind: 'swiss' | 'groups' | 'table' }>, season: Season, mine: Team | null): { name: string | null; lines: Line[] } {
  const lineOf = (r: TableRow): Line => ({ team: r.team, place: r.place, record: r.draws ? `${r.wins}–${r.draws}–${r.losses}` : `${r.wins}–${r.losses}`, points: r.points });
  if (now.kind === 'swiss') {
    return { name: null, lines: now.buckets.flatMap((b) => b.teams.map((x) => ({ team: x.team, record: `${b.w}–${b.l}`, points: null }))).map((x, i) => ({ ...x, place: i + 1 })).slice(0, 6) };
  }
  const table = (mine && season.tableOf(mine.id)) || season.tables[0];
  const at = mine ? table.rows.findIndex((r) => r.team.id === mine.id) : -1;
  // Six rows around the visitor's own team, or the first six.
  const from = Math.max(0, Math.min(at - 3, table.rows.length - 6));
  return { name: season.tables.length > 1 ? table.group.name : null, lines: table.rows.slice(at < 0 ? 0 : from).slice(0, 6).map(lineOf) };
}

function ShortTable({ now }: { now: Extract<Now, { kind: 'swiss' | 'groups' | 'table' }> }) {
  const season = useSeason();
  const persona = usePersona();
  const { name, lines } = tableOf(now, season, persona.team ?? null);
  return (
    <Area to={{ kind: 'tables' }} label={name ?? 'Tabela'}>
      {name && <p className="sb-ask font-logik-extended-bold !mb-2">{name}</p>}
      <ol className="v9-short">
        {lines.map((r) => (
          <li key={r.team.id} data-mine={r.team.id === persona.team?.id ? '' : undefined}>
            <span className="v9-short-place">{r.place}</span><TeamCrest team={r.team} size={28} /><span className="v9-short-name">{r.team.name}</span>
            <span className="v9-short-rec">{r.record}</span>{r.points !== null && <b className="font-logik-extended-bold">{r.points}</b>}
          </li>
        ))}
      </ol>
    </Area>
  );
}

// -- Playoffs and the placings --------------------------------------------------------------------

function Playoffs({ now }: { now: Extract<Now, { kind: 'playoffs' }> }) {
  return (
    <Area to={{ kind: 'bracket' }} label={now.round}>
      <ol className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3">
        {now.rounds.map((r, i) => (
          <li key={r.name} className="flex items-center gap-3">
            {i > 0 && <span aria-hidden className="w-6 h-px" style={{ background: 'var(--line-strong)' }} />}
            <span className={cn('text-[13px] whitespace-nowrap', r.state === 'now' && 'font-bold')} style={{ color: r.state === 'now' ? 'var(--ink-heading)' : r.state === 'done' ? 'var(--ink-muted)' : 'var(--ink)' }}>
              {r.state === 'now' && <span aria-hidden className="inline-block w-1.5 h-1.5 rounded-full mr-2 align-middle" style={{ background: 'var(--accent)' }} />}{r.name}
            </span>
          </li>
        ))}
      </ol>
      <div>{now.pairs.slice(0, 4).map((m) => <MatchRow key={m.id} match={m} showDay className="sb-match" />)}</div>
    </Area>
  );
}

function Placings({ now }: { now: Extract<Now, { kind: 'placings' }> }) {
  const t = useTranslations('v9');
  // The champion has the first screen: here the ones behind it.
  const rest = now.places.slice(1);
  const label = (p: (typeof now.places)[number]) => (p.place === 2 ? t('stage.places.second') : p.shared ? t('stage.places.thirdFourth') : p.place === 3 ? t('stage.places.third') : '4. miejsce');
  return (
    <div className="v9-placings">
      {rest.map((p) => (
        <div key={p.team.id} className="flex items-center gap-4 min-w-0">
          <TeamCrest team={p.team} size={56} />
          <span className="min-w-0">
            <span className="block text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>{label(p)}</span>
            <span className="block font-logik-extended-bold uppercase text-[18px]" style={{ color: 'var(--ink-heading)' }}>{p.team.name}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/** The stages, and under them what is on now beside the latest results. */
export function StagePart({ results }: { results: React.ReactNode }) {
  const season = useSeason();
  const t = useTranslations('v9');
  // FIXTURE: the draw's date is invented (nobody enters one), so it is not a stage here.
  const steps = stepsOf(season).filter((s) => s.kind !== 'draw');
  const now = nowOf(season);
  return (
    <section className="v9-gutter v9-stage" aria-label={t('stage.title')}>
      <Area to={{ kind: 'schedule' }} label={t('stage.title')}><Steps steps={steps} /></Area>
      {now && (
        <div className="v9-stage-now">
          {now.kind === 'playoffs' ? <Playoffs now={now} /> : now.kind === 'placings' ? <Area to={{ kind: 'bracket' }} label={t('words.bracket')}><Placings now={now} /></Area> : <ShortTable now={now} />}
          {results}
        </div>
      )}
    </section>
  );
}
