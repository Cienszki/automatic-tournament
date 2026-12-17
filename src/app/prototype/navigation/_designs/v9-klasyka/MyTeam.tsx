'use client';

// Moja drużyna: the visitor's team page with what is next on top, visible only to its members.
// The next match (opponent, time, whether the time is confirmed, the lobby on match day), the
// captain's tasks with their deadlines, then the team's own columns.

import { Check, Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { useNow, usePersona, useSeason } from '../../_shared/context';
import { lobbyOf, timeConfirmed } from '../../_shared/fixtures/myteam';
import { PlaceLink } from '../../_shared/nav';
import { FitText, Label, LiveBadge, Pane, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { PrimaryButton } from '../../_shared/pieces/links';
import { MatchRow, untilText } from '../../_shared/pieces/matches';
import { TeamColor } from '../../_shared/pieces/team';
import { Availability, SignInButtons } from '../../_shared/screens/AccountScreens';
import { TeamColumns } from '../../_shared/screens/TeamScreens';
import type { SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import type { Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { MY_TEAM } from './model';
import { useTasks, type Task } from './tasks';

const link = 'inline-flex items-center min-h-[40px] text-[14px] font-semibold hover:underline underline-offset-4';

function Copyable({ label, value }: { label: string; value: string }) {
  const t = useTranslations('v9');
  const [copied, setCopied] = useState(false);
  return (
    <span className="flex items-center gap-3 min-w-0">
      <span className="text-[12px] uppercase tracking-[0.14em] w-16 shrink-0" style={{ color: 'var(--ink-muted)' }}>{label}</span>
      <span className="font-logik-extended-bold tabular-nums truncate" style={{ color: 'var(--ink-heading)' }}>{value}</span>
      <button type="button" onClick={() => { void navigator.clipboard?.writeText(value).catch(() => {}); setCopied(true); window.setTimeout(() => setCopied(false), 1600); }}
        className="ml-auto shrink-0 inline-flex items-center gap-1.5 h-8 px-2.5 text-[12.5px] rounded-full transition-colors hover:bg-[var(--wash)]" style={{ color: 'var(--ink-muted)' }}>
        {copied ? <Check className="w-3.5 h-3.5" aria-hidden /> : <Copy className="w-3.5 h-3.5" aria-hidden />}{copied ? t('myteam.copied') : t('myteam.copy')}
      </button>
    </span>
  );
}

function NextMatch({ team, m }: { team: Team; m: SeasonMatch }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const now = useNow(30_000);
  const opp = season.opponent(m, team.id);
  const w = m.at === null ? null : words(m.at, season.zone);
  const confirmed = timeConfirmed(m, season.now);
  const lobby = opp ? lobbyOf(m, [team.tag ?? team.name.slice(0, 4).toUpperCase(), opp.tag ?? opp.name.slice(0, 4).toUpperCase()], now, season.zone) : null;
  const live = m.status === 'live';
  return (
    <section className="min-w-0">
      <Label color="var(--team)">{live ? t('myteam.live') : t('myteam.next')}</Label>
      <PlaceLink to={m.place} className="group flex items-center gap-4 sm:gap-6 pt-3">
        <TeamCrest team={team} size={64} className="max-sm:!w-12 max-sm:!h-12" />
        <span className="font-logik-extended-bold text-[13px] uppercase tracking-[0.12em] shrink-0" style={{ color: 'var(--ink-muted)' }}>{shared('common.vs')}</span>
        <TeamCrest team={opp} size={64} className="max-sm:!w-12 max-sm:!h-12" />
        <span className="min-w-0 flex-1">
          <FitText text={opp?.name ?? shared('common.tbd')} max={26} min={15} lines={2} className="font-logik-extended-bold uppercase group-hover:underline underline-offset-4" style={{ color: 'var(--ink-title)' }} />
          {live
            ? <span className="flex items-center gap-2 mt-1"><LiveBadge>{shared('common.live')}</LiveBadge><span className="font-logik-extended-bold tabular-nums text-[18px]" style={{ color: 'var(--ink-heading)' }}>{m.a === team.id ? `${m.scoreA ?? 0}:${m.scoreB ?? 0}` : `${m.scoreB ?? 0}:${m.scoreA ?? 0}`}</span></span>
            : <span className="block mt-1 text-[14px] tabular-nums" style={{ color: 'var(--ink)' }}>{w ? <>{w.weekdayLong} {w.dateLong}, <b style={{ color: 'var(--ink-heading)' }}>{w.time}</b> <span style={{ color: 'var(--ink-muted)' }}>· {untilText(m.at!, now)}</span></> : shared('schedule.toBeSet')}</span>}
        </span>
      </PlaceLink>
      {!live && m.at !== null && (
        <p className="mt-3 flex items-center gap-2 text-[13px]" style={{ color: confirmed ? 'var(--ink)' : 'var(--ink-muted)' }}>
          <span aria-hidden className="w-2 h-2 rounded-full" style={{ background: confirmed ? 'var(--accent)' : 'transparent', boxShadow: confirmed ? undefined : 'inset 0 0 0 1.5px var(--ink-muted)' }} />
          {confirmed ? t('myteam.confirmed') : t('myteam.unconfirmed')}
        </p>
      )}
      {lobby && (
        <div className="mt-4 grid gap-1.5 max-w-[460px] py-3" style={{ borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }}>
          <Copyable label={t('myteam.lobby')} value={lobby.name} />
          <Copyable label={t('myteam.password')} value={lobby.password} />
          {now < lobby.opens && <p className="text-[12.5px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{t('myteam.lobbyOpens', { time: words(lobby.opens, season.zone).time })}</p>}
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-x-6">
        {opp && <PlaceLink to={opp.place} className={link} style={{ color: 'var(--ink-heading)' }}>{t('myteam.opponent')}</PlaceLink>}
        {opp && <PlaceLink to={{ kind: 'prep', pair: [team.slug, opp.slug] }} className={link} style={{ color: 'var(--ink-heading)' }}>{t('myteam.prep')}</PlaceLink>}
      </div>
    </section>
  );
}

function TaskRow({ task, team, open, onToggle, children }: { task: Task; team: Team; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const now = useNow(30_000);
  const w = task.due === null ? null : words(task.due, season.zone);
  const opp = season.opponent(task.match, team.id);
  return (
    <li style={{ borderBottom: '1px solid var(--line)' }}>
      <button type="button" aria-expanded={open} onClick={onToggle} className="w-full flex items-center gap-3 min-h-[60px] px-1 text-left transition-colors hover:bg-[var(--wash)]">
        <span aria-hidden className="w-6 h-6 shrink-0 rounded-full grid place-items-center" style={task.done ? { background: 'var(--accent)', color: '#fff' } : { boxShadow: 'inset 0 0 0 2px var(--line-strong)' }}>{task.done && <Check className="w-3.5 h-3.5" />}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{t(`myteam.${task.id}`)}</span>
          <span className="block text-[12.5px] tabular-nums truncate" style={{ color: 'var(--ink-muted)' }}>
            {[task.id === 'roster' && opp ? `${shared('common.vs')} ${opp.name}` : null, w ? t('myteam.due', { day: w.weekday, time: w.time }) : null, task.due !== null && !task.done ? untilText(task.due, now) : null].filter(Boolean).join(' · ')}
          </span>
        </span>
        <span className="text-[12.5px] font-semibold shrink-0" style={{ color: task.done ? 'var(--ink-muted)' : 'var(--mark)' }}>{task.done ? t('myteam.done') : t('myteam.todo')}</span>
      </button>
      {open && <div className="pl-10 pr-1 pt-1 pb-5 v9-fade">{children}</div>}
    </li>
  );
}

function Lineup({ team, chosen, onSave }: { team: Team; chosen: string[] | null; onSave: (ids: string[] | null) => void }) {
  const t = useTranslations('v9');
  const starters = team.players.filter((p) => !p.substitute).slice(0, 5).map((p) => p.id);
  const [picked, setPicked] = useState<string[]>(chosen ?? starters);
  const flip = (id: string) => setPicked((x) => (x.includes(id) ? x.filter((y) => y !== id) : x.length < 5 ? [...x, id] : x));
  return (
    <div>
      <p className="text-[13px] mb-2" style={{ color: 'var(--ink-muted)' }}>{t('myteam.pick')} · <span className="tabular-nums">{t('myteam.picked', { n: picked.length })}</span></p>
      <ul className="flex flex-wrap gap-2">
        {team.players.map((p) => {
          const on = picked.includes(p.id);
          return (
            <li key={p.id}>
              <button type="button" aria-pressed={on} onClick={() => flip(p.id)} className="inline-flex items-center gap-2 h-10 pl-1 pr-3.5 rounded-full text-[13.5px] transition-colors"
                style={on ? { background: 'color-mix(in srgb, var(--team) 22%, transparent)', boxShadow: 'inset 0 0 0 1.5px var(--team)', color: 'var(--ink-heading)' } : { boxShadow: 'inset 0 0 0 1px var(--line-strong)', color: 'var(--ink-muted)' }}>
                <PlayerAvatar player={p} size={30} />{p.name}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <PrimaryButton disabled={picked.length !== 5} onClick={() => onSave(picked)} className="!px-5 !py-2.5 !text-[12.5px]">{t('myteam.confirmRoster')}</PrimaryButton>
        {chosen && <button type="button" onClick={() => onSave(null)} className="text-[13px] hover:underline underline-offset-4" style={{ color: 'var(--ink-muted)' }}>{t('myteam.change')}</button>}
      </div>
    </div>
  );
}

function Tasks({ team }: { team: Team }) {
  const t = useTranslations('v9');
  const persona = usePersona();
  const tasks = useTasks();
  const [open, setOpen] = useState<Task['id'] | null>(null);
  if (!tasks.list.length) return null;
  return (
    <section className="min-w-0">
      <Label color="var(--team)">{t('myteam.tasks')}</Label>
      <ul>
        {tasks.list.map((task) => (
          <TaskRow key={task.id} task={task} team={team} open={open === task.id} onToggle={() => setOpen(open === task.id ? null : task.id)}>
            {task.id === 'roster'
              ? <Lineup team={team} chosen={tasks.lineup} onSave={(ids) => { tasks.setLineup(ids); if (ids) setOpen(null); }} />
              : (
                <div>
                  <Availability team={team} me={persona.player?.id ?? null} />
                  <PrimaryButton onClick={() => { tasks.setAvailability(true); setOpen(null); }} className="mt-4 !px-5 !py-2.5 !text-[12.5px]">{t('myteam.saveAvailability')}</PrimaryButton>
                </div>
              )}
          </TaskRow>
        ))}
      </ul>
    </section>
  );
}

export function MyTeamPage() {
  const t = useTranslations('v9');
  const season = useSeason();
  const persona = usePersona();
  const team = persona.team;
  if (!team) {
    return (
      <div className="v9-zoom v9-gutter py-16 flex flex-col items-center gap-6 text-center">
        <h1 data-screen-title tabIndex={-1} className="font-logik-extended-bold uppercase text-2xl" style={{ color: 'var(--ink-title)' }}>{t('words.myteam')}</h1>
        <p style={{ color: 'var(--ink-muted)' }}>{t('myteam.membersOnly')}</p>
        {persona.key === 'guest' && <SignInButtons after={MY_TEAM} className="justify-center" />}
      </div>
    );
  }
  const next = season.drawn ? season.nextOf(team.id) : null;
  const last = season.drawn ? season.lastOf(team.id) : null;
  return (
    <Pane className="!h-auto">
      <TeamColor team={team}>
        <div className="v9-myteam">
          <header className="site-gutter pt-6 pb-5 flex items-center gap-4" style={{ borderBottom: '1px solid var(--line)' }}>
            <TeamCrest team={team} size={44} />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: 'var(--mark)' }}>{t('words.myteam')}</p>
              <h1 data-screen-title tabIndex={-1} className="outline-none"><FitText text={team.name} max={26} min={16} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} /></h1>
            </div>
            <PlaceLink to={team.place} className={cn(link, 'shrink-0')} style={{ color: 'var(--ink-heading)' }}>{t('myteam.team')}</PlaceLink>
          </header>
          <div className="site-gutter py-7 grid gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            {next ? <NextMatch team={team} m={next} /> : (
              <section>
                <Label color="var(--team)">{t('myteam.next')}</Label>
                <p className="py-3" style={{ color: 'var(--ink-muted)' }}>{t('myteam.none')}</p>
                {last && <MatchRow match={last} />}
              </section>
            )}
            {persona.isCaptain ? <Tasks team={team} /> : last && next ? <section><Label color="var(--team)">{shared('team.last')}</Label><MatchRow match={last} /></section> : null}
          </div>
          <div style={{ borderTop: '1px solid var(--line)' }}><TeamColumns team={team} /></div>
        </div>
      </TeamColor>
    </Pane>
  );
}
