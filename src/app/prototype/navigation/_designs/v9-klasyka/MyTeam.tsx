'use client';

// Moja drużyna: the team's desk, visible only to its members (round 2 item 5, round 7). Not a second
// team page: the team's name opens that. What is next (the match with its time, whether the time is
// confirmed, the lobby on match day; or the next round while its pairs are unknown), the tasks with
// their deadlines, the line-up for the match, the week's availability, and the results to confirm.
// During sign-ups: the squad to confirm. Each task leads to its part of the desk, where it is done.

import { Check, Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useState } from 'react';
import { useNow, usePersona, useSeason } from '../../_shared/context';
import { lobbyOf, timeConfirmed } from '../../_shared/fixtures/myteam';
import { PlaceLink } from '../../_shared/nav';
import { FitText, Label, LiveBadge, Pane, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { PrimaryButton } from '../../_shared/pieces/links';
import { untilText } from '../../_shared/pieces/matches';
import { RoleIcon, TeamBackdrop, TeamColor, resultColor } from '../../_shared/pieces/team';
import { Availability, SignInButtons } from '../../_shared/screens/AccountScreens';
import type { SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import type { Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { MY_TEAM } from './model';
import { useTasks, type Task, type TaskId, type Tasks } from './tasks';

const link = 'inline-flex items-center min-h-[40px] text-[14px] font-semibold hover:underline underline-offset-4';
const SECTION: Record<TaskId, string> = { squad: 'desk-squad', result: 'desk-results', time: 'desk-next', roster: 'desk-lineup', availability: 'desk-availability' };
const scoreFor = (m: SeasonMatch, teamId: string) => (m.a === teamId ? `${m.scoreA ?? 0}:${m.scoreB ?? 0}` : `${m.scoreB ?? 0}:${m.scoreA ?? 0}`);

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

/** A task's deadline in words: the day, the date and the hour, and how long is left. */
function useDue() {
  const t = useTranslations('v9');
  const season = useSeason();
  const now = useNow(30_000);
  return (due: number | null, done: boolean) => {
    if (due === null) return null;
    const w = words(due, season.zone);
    return [t('desk.due', { day: w.weekday, date: w.date, time: w.time }), done ? null : due < now ? t('desk.late') : untilText(due, now)].filter(Boolean).join(' · ');
  };
}

// -- What is next ------------------------------------------------------------------------------------

function NextMatch({ team, m, tasks, captain }: { team: Team; m: SeasonMatch; tasks: Tasks; captain: boolean }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const now = useNow(30_000);
  const opp = season.opponent(m, team.id);
  const w = m.at === null ? null : words(m.at, season.zone);
  const confirmed = timeConfirmed(m, season.now) || tasks.list.some((x) => x.id === 'time' && x.done);
  const answer = tasks.list.find((x) => x.id === 'time' && !x.done);
  const lobby = opp ? lobbyOf(m, [team.tag ?? team.name.slice(0, 4).toUpperCase(), opp.tag ?? opp.name.slice(0, 4).toUpperCase()], now, season.zone) : null;
  const live = m.status === 'live';
  return (
    <section id={SECTION.time} className="min-w-0 scroll-mt-24">
      <Label color="var(--team)">{live ? t('desk.live') : t('desk.next')}</Label>
      <PlaceLink to={m.place} className="group flex items-center gap-4 sm:gap-6 pt-3">
        <TeamCrest team={opp} size={64} className="max-sm:!w-12 max-sm:!h-12" />
        <span className="min-w-0 flex-1">
          <FitText text={opp?.name ?? shared('common.tbd')} max={26} min={15} lines={2} className="font-logik-extended-bold uppercase group-hover:underline underline-offset-4" style={{ color: 'var(--ink-title)' }} />
          {live
            ? <span className="flex items-center gap-2 mt-1"><LiveBadge>{shared('common.live')}</LiveBadge><span className="font-logik-extended-bold tabular-nums text-[18px]" style={{ color: 'var(--ink-heading)' }}>{scoreFor(m, team.id)}</span></span>
            : <span className="block mt-1 text-[14px] tabular-nums" style={{ color: 'var(--ink)' }}>{w ? <>{w.weekdayLong} {w.dateLong}, <b style={{ color: 'var(--ink-heading)' }}>{w.time}</b> <span style={{ color: 'var(--ink-muted)' }}>· {untilText(m.at!, now)}</span></> : shared('schedule.toBeSet')}</span>}
        </span>
      </PlaceLink>
      {!live && m.at !== null && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
          <span className="flex items-center gap-2" style={{ color: confirmed ? 'var(--ink)' : 'var(--ink-heading)' }}>
            <span aria-hidden className="w-2 h-2 rounded-full" style={{ background: confirmed ? 'var(--accent)' : 'transparent', boxShadow: confirmed ? undefined : 'inset 0 0 0 1.5px var(--mark)' }} />
            {confirmed ? t('desk.timeConfirmed') : t('desk.theyProposed', { team: opp?.name ?? '' })}
          </span>
          {captain && answer && <PrimaryButton onClick={tasks.confirmTime} className="!px-4 !py-2 !text-[12px]">{t('desk.confirmTime')}</PrimaryButton>}
        </div>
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

/** A round whose pairs come only after the current one: its name and start, and that the rival comes later. */
function NextRound({ task }: { task: Task }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const start = task.due === null ? null : words(task.due + 60 * 60 * 1000, season.zone);
  return (
    <section className="min-w-0">
      <Label color="var(--team)">{t('desk.nextRound')}</Label>
      <p className="pt-2 font-logik-extended-bold uppercase text-[22px]" style={{ color: 'var(--ink-title)' }}>{task.round}</p>
      {start && <p className="text-[14px] tabular-nums" style={{ color: 'var(--ink)' }}>{start.weekdayLong} {start.dateLong}, <b style={{ color: 'var(--ink-heading)' }}>{start.time}</b></p>}
      <p className="mt-1 text-[13px]" style={{ color: 'var(--ink-muted)' }}>{t('desk.pairsLater')}</p>
    </section>
  );
}

// -- The tasks ---------------------------------------------------------------------------------------

function TaskList({ team, tasks, captain }: { team: Team; tasks: Tasks; captain: boolean }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const due = useDue();
  if (!tasks.list.length) return null;
  const title = (x: Task) => {
    const opp = x.match ? season.opponent(x.match, team.id)?.name ?? shared('common.tbd') : '';
    if (x.id === 'roster' && !x.match) return t('desk.rosterRound', { round: x.round ?? '' });
    return t(`desk.${x.id}`, { team: opp });
  };
  const open = tasks.list.filter((x) => !x.done).length;
  return (
    <section className="min-w-0 max-lg:order-first">
      <Label color="var(--team)" right={open ? undefined : t('desk.allDone')}>{captain ? t('desk.tasks') : t('desk.mine')}</Label>
      <ul>
        {tasks.list.map((x) => (
          <li key={x.id} style={{ borderBottom: '1px solid var(--line)' }}>
            <a href={`#${SECTION[x.id]}`} onClick={(e) => { e.preventDefault(); document.getElementById(SECTION[x.id])?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }}
              className="flex items-center gap-3 min-h-[58px] px-1 transition-colors hover:bg-[var(--wash)]">
              <span aria-hidden className="w-6 h-6 shrink-0 rounded-full grid place-items-center" style={x.done ? { background: 'var(--accent)', color: '#fff' } : { boxShadow: 'inset 0 0 0 2px var(--line-strong)' }}>{x.done && <Check className="w-3.5 h-3.5" />}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold" style={{ color: x.done ? 'var(--ink-muted)' : 'var(--ink-heading)' }}>{title(x)}</span>
                <span className="block text-[12.5px] tabular-nums truncate" style={{ color: 'var(--ink-muted)' }}>{due(x.due, x.done)}</span>
              </span>
              <span className="text-[12.5px] font-semibold shrink-0" style={{ color: x.done ? 'var(--ink-muted)' : 'var(--mark)' }}>{x.done ? t('myteam.done') : t('myteam.todo')}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

// -- The line-up, the squad, the availability, the results --------------------------------------------

function Lineup({ team, tasks, captain }: { team: Team; tasks: Tasks; captain: boolean }) {
  const t = useTranslations('v9');
  const chosen = tasks.lineup;
  const starters = team.players.filter((p) => !p.substitute).slice(0, 5).map((p) => p.id);
  const [picked, setPicked] = useState<string[]>(chosen ?? starters);
  const flip = (id: string) => setPicked((x) => (x.includes(id) ? x.filter((y) => y !== id) : x.length < 5 ? [...x, id] : x));
  const task = tasks.list.find((x) => x.id === 'roster');
  if (!task) return null;
  if (!captain) {
    const five = team.players.filter((p) => chosen?.includes(p.id));
    return (
      <section id={SECTION.roster} className="min-w-0 scroll-mt-24">
        <Label color="var(--team)">{t('desk.lineup')}</Label>
        {five.length ? <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-1">{five.map((p) => <li key={p.id} className="flex items-center gap-2 text-[14px]"><PlayerAvatar player={p} size={28} />{p.name}</li>)}</ul>
          : <p className="pt-1 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('desk.lineupNotYet')}</p>}
      </section>
    );
  }
  return (
    <section id={SECTION.roster} className="min-w-0 scroll-mt-24">
      <Label color="var(--team)" right={<span className="tabular-nums">{t('myteam.picked', { n: picked.length })}</span>}>{t('desk.lineup')}</Label>
      <ul className="flex flex-wrap gap-2 pt-1">
        {team.players.map((p) => {
          const on = picked.includes(p.id);
          return (
            <li key={p.id}>
              <button type="button" aria-pressed={on} onClick={() => { flip(p.id); if (chosen) tasks.setLineup(null); }} className="inline-flex items-center gap-2 h-10 pl-1 pr-3.5 rounded-full text-[13.5px] transition-colors"
                style={on ? { background: 'color-mix(in srgb, var(--team) 22%, transparent)', boxShadow: 'inset 0 0 0 1.5px var(--team)', color: 'var(--ink-heading)' } : { boxShadow: 'inset 0 0 0 1px var(--line-strong)', color: 'var(--ink-muted)' }}>
                <PlayerAvatar player={p} size={30} />{p.name}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        {chosen ? <span className="inline-flex items-center gap-2 text-[13.5px]" style={{ color: 'var(--ink)' }}><Check className="w-4 h-4" style={{ color: 'var(--mark)' }} aria-hidden />{t('myteam.done')}</span>
          : <PrimaryButton disabled={picked.length !== 5} onClick={() => tasks.setLineup(picked)} className="!px-5 !py-2.5 !text-[12.5px]">{t('myteam.confirmRoster')}</PrimaryButton>}
      </div>
    </section>
  );
}

function Squad({ team, tasks, captain }: { team: Team; tasks: Tasks; captain: boolean }) {
  const t = useTranslations('v9');
  const task = tasks.list.find((x) => x.id === 'squad');
  return (
    <section id={SECTION.squad} className="min-w-0 scroll-mt-24">
      <Label color="var(--team)" right={team.totalMmr > 0 ? shared('common.mmr', { n: team.totalMmr.toLocaleString('pl-PL') }) : undefined}>{t('desk.squadTitle')}</Label>
      <ul>
        {team.players.map((p) => (
          <li key={p.id} className="flex items-center gap-3 min-h-[48px] px-1" style={{ borderBottom: '1px solid var(--line)' }}>
            <span style={{ color: 'var(--ink-muted)' }}><RoleIcon role={p.role} /></span>
            <PlayerAvatar player={p} size={32} />
            <span className="flex-1 min-w-0 truncate font-semibold">{p.name}</span>
            <span className="text-[13px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{[p.substitute ? shared('team.substitute') : null, p.mmr ? shared('common.mmr', { n: p.mmr }) : null].filter(Boolean).join(' · ')}</span>
          </li>
        ))}
      </ul>
      {captain && task && (
        <div className="mt-4 flex flex-wrap items-center gap-4">
          {task.done ? <span className="inline-flex items-center gap-2 text-[13.5px]"><Check className="w-4 h-4" style={{ color: 'var(--mark)' }} aria-hidden />{t('myteam.done')}</span>
            : <PrimaryButton onClick={tasks.confirmSquad} className="!px-5 !py-2.5 !text-[12.5px]">{t('myteam.confirmRoster')}</PrimaryButton>}
          <span className="text-[13px]" style={{ color: 'var(--ink-muted)' }}>{t('desk.squadDue')}</span>
        </div>
      )}
    </section>
  );
}

function AvailabilityPart({ team, tasks, me }: { team: Team; tasks: Tasks; me: string | null }) {
  const t = useTranslations('v9');
  const task = tasks.list.find((x) => x.id === 'availability');
  if (!task) return null;
  return (
    <section id={SECTION.availability} className="min-w-0 scroll-mt-24">
      <Label color="var(--team)">{t('desk.availabilityTitle')}</Label>
      <Availability team={team} me={me} />
      <div className="mt-4 flex items-center gap-4">
        {task.done ? <span className="inline-flex items-center gap-2 text-[13.5px]"><Check className="w-4 h-4" style={{ color: 'var(--mark)' }} aria-hidden />{t('myteam.done')}</span>
          : <PrimaryButton onClick={() => tasks.setAvailability(true)} className="!px-5 !py-2.5 !text-[12.5px]">{t('myteam.saveAvailability')}</PrimaryButton>}
      </div>
    </section>
  );
}

/** The team's played matches, newest first; the one whose result waits for the captain says so. */
function Results({ team, tasks, captain }: { team: Team; tasks: Tasks; captain: boolean }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const played = season.matchesOf(team.id).filter((m) => m.status === 'done').sort((a, b) => b.end - a.end);
  const confirm = tasks.list.find((x) => x.id === 'result');
  if (!played.length) return null;
  return (
    <section id={SECTION.result} className="min-w-0 scroll-mt-24">
      <Label color="var(--team)" right={shared('common.matches', { n: played.length })}>{t('desk.results')}</Label>
      <ul>
        {played.map((m) => {
          const opp = season.opponent(m, team.id);
          const r = season.resultFor(m, team.id);
          const w = words(m.at ?? m.end, season.zone);
          const mine = confirm?.match?.id === m.id ? confirm : null;
          return (
            <li key={m.id} style={{ borderBottom: '1px solid var(--line)' }}>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-h-[44px] px-1 py-1">
                <span className="w-[3px] self-stretch my-0.5" style={{ background: r === 'W' ? 'var(--mark)' : 'var(--line-strong)' }} />
                <PlaceLink to={m.place} className="flex flex-1 min-w-[220px] items-center gap-2.5 hover:underline underline-offset-4">
                  <TeamCrest team={opp} size={24} />
                  <span className="flex-1 min-w-0 truncate text-[14px]">{opp?.name ?? shared('common.tbd')}</span>
                  <span className="font-logik-extended-bold tabular-nums" style={{ color: resultColor(r) ?? 'var(--ink)' }}>{scoreFor(m, team.id)}</span>
                  <span className="w-11 text-right text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{w.date}</span>
                </PlaceLink>
                {mine && captain && (mine.done
                  ? <span className="shrink-0 inline-flex items-center gap-1.5 text-[12.5px]" style={{ color: 'var(--ink-muted)' }}><Check className="w-3.5 h-3.5" aria-hidden />{t('desk.resultConfirmed')}</span>
                  : <PrimaryButton onClick={tasks.confirmResult} className="shrink-0 ml-auto !px-3.5 !py-1.5 !text-[12px]">{t('desk.confirmResult')}</PrimaryButton>)}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// -- The page ----------------------------------------------------------------------------------------

/** The desk's head: the team on its dark band; its name opens the team's page. */
function DeskHead({ team }: { team: Team }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const row = season.tableOf(team.id)?.rows.find((r) => r.team.id === team.id);
  const kicker = [t('words.myteam'), team.tag && `[${team.tag}]`, row && row.played > 0 ? shared('team.place', { n: season.rankOf(team.id) }) : null].filter(Boolean) as string[];
  return (
    <header className="relative overflow-hidden text-white">
      <TeamBackdrop team={team} glow="6% 50%" />
      <span className="absolute inset-x-0 bottom-0 h-[3px]" aria-hidden style={{ background: 'var(--team)' }} />
      <div className="relative site-gutter py-6 flex items-center gap-5">
        <TeamCrest team={team} size={84} className="drop-shadow-[0_10px_30px_rgba(0,0,0,.6)] max-sm:!w-14 max-sm:!h-14" />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-[0.3em] flex flex-wrap gap-x-3" style={{ color: 'color-mix(in srgb, var(--team) 65%, #fff)' }}>{kicker.map((k) => <span key={k}>{k}</span>)}</p>
          <h1 data-screen-title tabIndex={-1} className="mt-1 outline-none">
            <PlaceLink to={team.place} className="block hover:underline underline-offset-[6px] decoration-2"><FitText text={team.name} max={44} min={18} lines={2} className="font-logik-extended-bold uppercase leading-[0.95]" /></PlaceLink>
          </h1>
        </div>
      </div>
    </header>
  );
}

export function MyTeamPage() {
  const t = useTranslations('v9');
  const season = useSeason();
  const persona = usePersona();
  const tasks = useTasks();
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
  const captain = persona.isCaptain;
  const next = season.drawn ? season.nextOf(team.id) : null;
  const shownNext = next && (next.status === 'live' || (next.a && next.b)) ? next : null;
  const round = !shownNext ? tasks.list.find((x) => x.id === 'roster' && !x.match) : undefined;
  return (
    <Pane className="!h-auto">
      <TeamColor team={team}>
        <div className="v9-myteam">
          <DeskHead team={team} />
          <div className="site-gutter py-7 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <div className="grid gap-10 content-start min-w-0">
              {shownNext && <NextMatch team={team} m={shownNext} tasks={tasks} captain={captain} />}
              {round && <NextRound task={round} />}
              {!season.drawn && <Squad team={team} tasks={tasks} captain={captain} />}
              <Lineup key={tasks.list.find((x) => x.id === 'roster')?.match?.id ?? 'round'} team={team} tasks={tasks} captain={captain} />
              <Results team={team} tasks={tasks} captain={captain} />
            </div>
            <div className="grid gap-10 content-start min-w-0 max-lg:order-first">
              <TaskList team={team} tasks={tasks} captain={captain} />
              <AvailabilityPart team={team} tasks={tasks} me={persona.player?.id ?? null} />
            </div>
          </div>
        </div>
      </TeamColor>
    </Pane>
  );
}
