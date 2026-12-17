'use client';

// Etap turnieju on Start: a full-width part of the page. The stages in order with their dates and
// the current one marked; under them what matters now in this format.

import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { FitText, TeamCrest } from '../../_shared/pieces/basics';
import { groupColor } from '../../_shared/pieces/GroupTable';
import { MatchRow } from '../../_shared/pieces/matches';
import type { Season, TableRow } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import { nowOf, stepsOf, type Bucket, type GroupNow, type Now, type Step, type SwissTeam } from './stages';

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
    <ol className="v9-steps flex overflow-x-auto nav-noscroll -mx-1 px-1">
      {steps.map((s) => (
        <li key={s.id} data-state={s.state} className="v9-step relative flex-1 min-w-[132px] pt-5 pr-4" aria-current={s.state === 'now' ? 'step' : undefined}>
          <span aria-hidden className="v9-step-dot absolute left-0 top-0 grid place-items-center">{s.state === 'done' && <Check className="w-2.5 h-2.5" />}</span>
          <span className="block font-logik-extended-bold uppercase text-[13px] tracking-[0.06em] leading-tight">{name(s)}</span>
          <span className="block mt-1 text-[12.5px] tabular-nums whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>{datesOf(season, s)}{s.state === 'now' && <span className="ml-2 font-semibold" style={{ color: 'var(--mark)' }}>{t('stage.now')}</span>}</span>
        </li>
      ))}
    </ol>
  );
}

// -- Swiss ---------------------------------------------------------------------------------------

function SwissTeamRow({ x, record }: { x: SwissTeam; record?: boolean }) {
  const t = useTranslations('v9');
  return (
    <li>
      <PlaceLink to={x.team.place} className={cn('v9-now-row group flex items-center gap-2.5 min-h-[38px] pl-2 pr-1', x.status === 'out' && 'opacity-45')} data-through={x.status === 'through' ? '' : undefined}>
        <TeamCrest team={x.team} size={24} />
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold group-hover:underline underline-offset-4">{x.team.name}</span>
        {record && <span className="tabular-nums text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>{x.w}–{x.l}</span>}
        {x.status && <span className="text-[10.5px] uppercase tracking-[0.12em] font-bold" style={{ color: x.status === 'through' ? 'var(--mark)' : 'var(--ink-muted)' }}>{t(`stage.${x.status}`)}</span>}
      </PlaceLink>
    </li>
  );
}

function Swiss({ buckets, seeded }: { buckets: Bucket[]; seeded: SwissTeam[] }) {
  const t = useTranslations('v9');
  return (
    <div className="v9-now-cols">
      {buckets.map((b) => (
        <section key={`${b.w}-${b.l}`} className="min-w-0">
          <h3 className="v9-now-head"><span className="font-logik-extended-bold tabular-nums text-[20px]" style={{ color: 'var(--ink-heading)' }}>{b.w}–{b.l}</span></h3>
          <ul>{b.teams.map((x) => <SwissTeamRow key={x.team.id} x={x} />)}</ul>
        </section>
      ))}
      {seeded.length > 0 && (
        <section className="min-w-0">
          <h3 className="v9-now-head"><span className="text-[12px] uppercase tracking-[0.16em] font-bold" style={{ color: 'var(--ink-heading)' }}>{t('stage.seeded')}</span></h3>
          <ul>{seeded.map((x) => <SwissTeamRow key={x.team.id} x={x} record />)}</ul>
        </section>
      )}
    </div>
  );
}

// -- Groups and a single table -------------------------------------------------------------------

function Row({ row }: { row: TableRow }) {
  return (
    <li>
      <PlaceLink to={row.team.place} className="v9-now-row group flex items-center gap-2.5 min-h-[38px] pr-1">
        <span className="w-5 text-right tabular-nums text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>{row.place}</span>
        <TeamCrest team={row.team} size={24} />
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold group-hover:underline underline-offset-4">{row.team.name}</span>
        <span className="tabular-nums text-[12.5px] w-10 text-right" style={{ color: 'var(--ink-muted)' }}>{row.draws ? `${row.wins}–${row.draws}–${row.losses}` : `${row.wins}–${row.losses}`}</span>
        <span className="tabular-nums text-[13px] font-bold w-7 text-right" style={{ color: 'var(--ink-heading)' }}>{row.points}</span>
      </PlaceLink>
    </li>
  );
}

function Group({ g }: { g: GroupNow }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const color = season.has.divisions ? groupColor(g.group, true) : null;
  return (
    <section className="min-w-0">
      <PlaceLink to={g.group.place} className="v9-now-head flex items-center gap-2 hover:underline underline-offset-4">
        {color && <span aria-hidden className="w-2 h-2 rotate-45" style={{ background: color }} />}
        <span className="text-[12px] uppercase tracking-[0.16em] font-bold" style={{ color: 'var(--ink-heading)' }}>{g.group.name}</span>
      </PlaceLink>
      <ul>
        {g.rows.map((r, i) => (
          <React.Fragment key={r.team.id}>
            {g.qualify !== null && i === g.qualify && <li aria-hidden className="v9-qualify"><span>{t('stage.qualify')}</span></li>}
            <Row row={r} />
          </React.Fragment>
        ))}
      </ul>
    </section>
  );
}

// -- Playoffs and the placings --------------------------------------------------------------------

function Playoffs({ now }: { now: Extract<Now, { kind: 'playoffs' }> }) {
  return (
    <div>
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
      <div className="v9-now-pairs">{now.pairs.map((m) => <MatchRow key={m.id} match={m} showDay className="!min-h-[54px]" />)}</div>
    </div>
  );
}

function Placings({ now }: { now: Extract<Now, { kind: 'placings' }> }) {
  const t = useTranslations('v9');
  const [first, ...rest] = now.places;
  const label = (p: (typeof now.places)[number]) => (p.place === 1 ? t('stage.places.first') : p.place === 2 ? t('stage.places.second') : p.shared ? t('stage.places.thirdFourth') : p.place === 3 ? t('stage.places.third') : '4.');
  return (
    <div className="flex flex-wrap items-end gap-x-12 gap-y-6">
      <PlaceLink to={first.team.place} className="group flex items-center gap-5 min-w-0">
        <span className="relative shrink-0">
          <span aria-hidden className="absolute inset-[-20%] rounded-full" style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--accent) 45%, transparent), transparent 70%)' }} />
          <TeamCrest team={first.team} size={84} className="relative" />
        </span>
        <span className="min-w-0">
          <span className="block text-[11px] uppercase tracking-[0.18em] font-bold" style={{ color: 'var(--mark)' }}>{label(first)}</span>
          <FitText text={first.team.name} max={28} min={16} lines={2} className="font-logik-extended-bold uppercase group-hover:underline underline-offset-4" style={{ color: 'var(--ink-title)' }} />
        </span>
      </PlaceLink>
      {rest.map((p) => (
        <PlaceLink key={p.team.id} to={p.team.place} className="group flex items-center gap-3 min-w-0 pb-1">
          <TeamCrest team={p.team} size={44} />
          <span className="min-w-0">
            <span className="block text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>{label(p)}</span>
            <span className="block font-logik-extended-bold uppercase text-[14px] group-hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{p.team.name}</span>
          </span>
        </PlaceLink>
      ))}
    </div>
  );
}

function NowPart({ now }: { now: Now }) {
  switch (now.kind) {
    case 'swiss': return <Swiss buckets={now.buckets} seeded={now.seeded} />;
    case 'groups': return <div className="v9-now-cols v9-now-groups">{now.groups.map((g) => <Group key={g.group.id} g={g} />)}</div>;
    case 'table': return <div className="max-w-[560px]"><Group g={{ group: now.table.group, rows: now.table.rows.slice(0, 10), qualify: null }} /></div>;
    case 'playoffs': return <Playoffs now={now} />;
    case 'placings': return <Placings now={now} />;
  }
}

export function StagePart() {
  const season = useSeason();
  const t = useTranslations('v9');
  const steps = stepsOf(season);
  const now = nowOf(season);
  return (
    <section className="v9-stage" aria-labelledby="v9-stage-title">
      <div className="v9-gutter py-8">
        <h2 id="v9-stage-title" className="v9-kicker font-logik-extended-bold mb-5">{t('stage.title')}</h2>
        <Steps steps={steps} />
        {now && <div className="mt-8"><NowPart now={now} /></div>}
      </div>
    </section>
  );
}
