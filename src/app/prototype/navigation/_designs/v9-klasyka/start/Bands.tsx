'use client';

// Below Start's first screen: one band for every place of the navigation, each a door to its place and each drawn
// its own way (WP-91): the member's team, the caster's work, all the teams as stripes, the newest record with its
// hero, the games side by side, the prizes, and during sign-ups who is in and how the tournament is played.

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import React from 'react';
import { cn } from '@/lib/utils';
import { HeroRender } from '@/components/stats-lab/kit';
import { useNow, usePersona, useSeason } from '../../../_shared/context';
import { teamColor } from '../../../_shared/fixtures/crests';
import type { PrizeItem, PrizePool } from '../../../_shared/fixtures/prizes';
import { placesOf } from '../../../_shared/fixtures/registration';
import { PICK_SHARES } from '../../../_shared/fixtures/startGames';
import { standingOf } from '../../../_shared/fixtures/teams';
import { PlaceLink } from '../../../_shared/nav';
import { PlayerAvatar, TeamCrest, useBox } from '../../../_shared/pieces/basics';
import { useCastable } from '../../../_shared/pieces/casters';
import { CrestFill } from '../../../_shared/pieces/crestTile';
import { MatchRow, untilText } from '../../../_shared/pieces/matches';
import { RoleIcon } from '../../../_shared/pieces/team';
import type { Place } from '../../../_shared/places';
import { fantasyRounds, pickemLock, roundScores } from '../../../_shared/season/games';
import { finalOrder, stillIn } from '../../../_shared/season/prizeRace';
import { words } from '../../../_shared/season/time';
import { ROLES, type Team } from '../../../_shared/season/world';
import { MY_TEAM } from '../model';
import type { Moment } from '../moment/model';
import { shortName } from '../pasy';
import { startRecords, type StartRecord } from '../startRecords';
import { stepsOf } from '../stages';
import { useTasks } from '../tasks';
import { BigText } from './BigText';
import { Stripes } from './Stripes';
import '../teams.css';
import './bands.css';

const CardFan = dynamic(() => import('./CardFan'), { ssr: false, loading: () => <div className="sb-fan" style={{ height: 288 }} /> });

export function Block({ title, to, note, children, className }: { title: string; to: Place; note?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('v9-block min-w-0', className)}>
      <div className="sb-head"><PlaceLink to={to} className="v9-kicker font-logik-extended-bold hover:underline underline-offset-4">{title}</PlaceLink>{note && <span>{note}</span>}</div>
      {children}
    </section>
  );
}

/** "3–1", with the draws between when there are any. */
const recordText = (r: { w: number; d: number; l: number }) => (r.d ? `${r.w}–${r.d}–${r.l}` : `${r.w}–${r.l}`);

// -- Moja drużyna ------------------------------------------------------------------------------------

export function MyTeamBand({ moment }: { moment: Moment | null }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const persona = usePersona();
  const now = useNow(30_000);
  const tasks = useTasks();
  const team = persona.team;
  if (!team) return null;
  const open = tasks.list.filter((x) => !x.done);
  const task = open[0];
  const next = season.drawn ? season.nextOf(team.id) : null;
  // The first screen already shows the member's own match: it is not said twice.
  const shown = moment?.kind === 'next' && moment.ours || moment?.kind === 'live' && next?.id === moment.match.id;
  const opp = next && !shown ? season.opponent(next, team.id) : null;
  const at = next?.at ? words(next.at, season.zone) : null;
  const due = task?.due ? words(task.due, season.zone) : null;
  const r = season.recordOfTeam(team.id);
  const taskName = !task ? null : task.id === 'roster' && !task.match ? t('desk.rosterRound', { round: task.round ?? '' })
    : task.id === 'availability' || task.id === 'squad' ? t(`desk.${task.id}`) : t(`desk.${task.id}`, { team: (task.match && season.opponent(task.match, team.id)?.name) ?? '' });
  return (
    <section className="sb-mine" style={{ ['--c' as string]: teamColor(team) }} aria-label={t('phone.words.myteam')}>
      <span aria-hidden className="sb-mine-tile"><CrestFill team={team} w={132} h={132} big /></span>
      <PlaceLink to={MY_TEAM} className="sb-mine-team">
        <span className="sb-mine-name"><BigText text={team.name} max={40} lines={2} valign="middle" style={{ color: 'var(--ink-title)' }} /></span>
        {season.drawn && <span className="sb-quiet">{[season.phase === 'stage' ? t('band.place', { n: season.rankOf(team.id) }) : null, recordText(r)].filter(Boolean).join(' · ')}</span>}
      </PlaceLink>
      {opp && next && (
        <PlaceLink to={next.place} className="sb-mine-next">
          <TeamCrest team={opp} size={52} />
          <span><small>{t('start.next')}</small><b>{opp.name}</b><span className="sb-quiet">{at ? `${at.weekday} ${at.dateLong}, ${at.time}` : t('hero.noTime')}</span></span>
        </PlaceLink>
      )}
      {task && taskName && (
        <PlaceLink to={MY_TEAM} className="sb-mine-task">
          <small>{t('band.todo')}</small><b>{taskName}</b>
          {due && <span className="sb-quiet">{t('desk.due', { day: due.weekday, date: due.date, time: due.time })} · {task.due! < now ? t('desk.late') : untilText(task.due!, now)}</span>}
        </PlaceLink>
      )}
    </section>
  );
}

// -- Kącik castera -----------------------------------------------------------------------------------

export function CasterBand() {
  const t = useTranslations('v9');
  const season = useSeason();
  const persona = usePersona();
  const castable = useCastable();
  if (!persona.isCaster) return null;
  const free = season.upcoming.filter((m) => castable(m) === 'claim');
  if (!free.length) return null;
  return (
    <Block title={t('band.noCaster')} to={{ kind: 'caster' }} note={free.length > 4 ? t('band.more', { n: free.length }) : null}>
      <div className="v9-results">{free.slice(0, 4).map((m) => <MatchRow key={m.id} match={m} showDay className="!min-h-[54px]" />)}</div>
    </Block>
  );
}

// -- Drużyny -----------------------------------------------------------------------------------------

function PhoneTeams({ teams }: { teams: readonly Team[] }) {
  return (
    <div className="v9-pasy-phone sb-phone-teams">
      {teams.map((x) => (
        <PlaceLink key={x.id} to={x.place} aria-label={x.name} style={{ ['--c' as string]: teamColor(x) }}>
          <span aria-hidden className="v9-pasy-phone-crest"><CrestFill team={x} w={62} h={60} /></span>
          <span aria-hidden className="v9-pasy-phone-tag">{x.name.length <= 7 ? x.name : shortName(x.name, x.tag)}</span>
        </PlaceLink>
      ))}
    </div>
  );
}

export function TeamsBand() {
  const t = useTranslations('v9');
  const season = useSeason();
  const [ref, box] = useBox<HTMLDivElement>();
  const small = box.w > 0 && box.w < 800;
  const reg = !season.drawn;
  const teams = reg ? season.signedUp : season.teams;
  if (!teams.length) return null;
  const line = (x: Team) => {
    if (reg) return null;
    const r = season.recordOfTeam(x.id);
    if (season.champion?.id === x.id) return t('start.champion');
    const played = r.w + r.l + r.d > 0;
    return played ? [season.phase === 'stage' ? t('band.place', { n: season.rankOf(x.id) }) : null, recordText(r)].filter(Boolean).join(' · ') : null;
  };
  const all = placesOf(season.world);
  return (
    <Block title={reg ? t('start.signedUp') : t('words.teams')} to={{ kind: 'teams' }} note={reg ? t('hero.places', { in: teams.length, all }) : null}>
      <div ref={ref} className="sb-teams">
        {box.w > 0 && (small
          ? reg ? <ul className="sb-names">{teams.map((x) => <li key={x.id}><PlaceLink to={x.place}><TeamCrest team={x} size={28} /><span>{x.name}</span></PlaceLink></li>)}</ul> : <PhoneTeams teams={teams} />
          : <Stripes teams={teams} places={reg ? all : 0} height={330} names wide={Math.min(560, box.w * 0.36)} first={(season.champion ?? teams.find((x) => reg || !standingOf(season, x)?.out) ?? teams[0]).id} line={line} />)}
      </div>
    </Block>
  );
}

// -- Statystyki --------------------------------------------------------------------------------------

function Holder({ r, size }: { r: StartRecord; size: number }) {
  const h = r.holder;
  return (
    <span className="sb-holder">
      {h.kind === 'team' ? <TeamCrest team={h.team} size={size} /> : <PlayerAvatar player={{ name: h.name, avatar: h.avatar }} size={size} />}
      <span><b>{h.name}</b>{h.kind === 'player' && h.team && <span className="sb-quiet">{h.team.name}</span>}</span>
    </span>
  );
}

export function StatsBand() {
  const t = useTranslations('v9');
  const season = useSeason();
  const [big, ...rest] = startRecords(season, 3);
  if (!big) return null;
  const open = (r: StartRecord): Place => r.match?.place ?? { kind: 'stats-page', id: 'rekordy' };
  const when = (r: StartRecord) => [r.opponent ? `${t('start.recordVs')} ${r.opponent.name}` : null, words(r.at, season.zone).dateLong].filter(Boolean).join(' · ');
  return (
    <Block title={t('start.records')} to={{ kind: 'stats-page', id: 'rekordy' }}>
      <div className="sb-stats" data-one={rest.length ? undefined : ''}>
        <PlaceLink to={open(big)} className="sb-rec">
          <span aria-hidden className="sb-rec-hero"><HeroRender heroId={big.heroId} sizes="900px" style={{ objectPosition: '50% 0' }} /></span>
          <span className="sb-rec-text">
            <span className="sb-label">{big.label}</span>
            <span className="sb-rec-value"><BigText text={big.text} max={210} lines={1} valign="middle" style={{ color: 'var(--ink-title)' }} /></span>
            <Holder r={big} size={52} />
            <span className="sb-quiet">{when(big)}</span>
            {big.beaten && <span className="sb-quiet">{t('start.recordBeat', { value: big.beaten.text, name: big.beaten.holder })}</span>}
          </span>
        </PlaceLink>
        {rest.length > 0 && <div className="sb-recs">
          {rest.map((r) => (
            <PlaceLink key={r.key} to={open(r)} className="sb-rec2">
              <span aria-hidden className="sb-rec2-hero"><HeroRender heroId={r.heroId} sizes="400px" style={{ objectPosition: '50% 0' }} /></span>
              <span className="sb-rec2-text"><span className="sb-label">{r.label}</span><span className="sb-rec2-value font-logik-extended-bold">{r.text}</span><Holder r={r} size={36} /></span>
            </PlaceLink>
          ))}
        </div>}
      </div>
    </Block>
  );
}

// -- The games ---------------------------------------------------------------------------------------

export function PickemTeaser() {
  const t = useTranslations('v9');
  const season = useSeason();
  const now = useNow(60_000);
  const teams = [...(season.drawn ? season.teams : season.signedUp)].sort((a, b) => (b.seedMmr ?? b.totalMmr ?? 0) - (a.seedMmr ?? a.totalMmr ?? 0)).slice(0, PICK_SHARES.length);
  if (!teams.length) return null;
  const lock = pickemLock(season);
  const at = words(lock, season.zone);
  const won = season.champion?.id;
  if (won && !teams.some((x) => x.id === won)) teams[teams.length - 1] = season.champion!;
  return (
    <Block title={t('phone.words.pickem')} to={{ kind: 'pickem' }} note={Number.isFinite(lock) && lock > now ? t('band.lock', { date: at.dateLong, time: at.time }) : null}>
      <p className="sb-ask font-logik-extended-bold">{won ? t('band.whoWon') : t('band.whoWins')}</p>
      <ol className="sb-shares">
        {teams.map((x, i) => (
          <li key={x.id} data-out={won && won !== x.id ? '' : undefined} style={{ ['--c' as string]: teamColor(x), ['--n' as string]: PICK_SHARES[i] / PICK_SHARES[0] }}>
            <TeamCrest team={x} size={30} />
            <span className="sb-share"><span>{x.name}</span><i /></span>
            <b className="font-logik-extended-bold">{PICK_SHARES[i]}%</b>
          </li>
        ))}
      </ol>
    </Block>
  );
}

function FantasyTeaser() {
  const t = useTranslations('v9');
  const season = useSeason();
  if (!season.hasStats) return null;
  // The last round that has points, and its best player at every position.
  const rounds = fantasyRounds(season).filter((r) => r.lock <= season.now);
  const found = [...rounds].reverse().map((r) => ({ r, scores: roundScores(season, r) })).find((x) => ROLES.every((role) => season.players.some((p) => p.role === role && x.scores.has(p.id))));
  if (!found) return null;
  const five = ROLES.map((role) => season.players.filter((p) => p.role === role && found.scores.has(p.id)).sort((a, b) => found.scores.get(b.id)! - found.scores.get(a.id)!)[0]).filter(Boolean);
  const max = Math.max(...five.map((p) => found.scores.get(p.id)!));
  return (
    <Block title={t('phone.words.fantasy')} to={{ kind: 'fantasy' }} note={found.r.label}>
      <p className="sb-ask font-logik-extended-bold">{t('band.bestFive')}</p>
      <ol className="sb-five">
        {five.map((p) => {
          const n = found.scores.get(p.id)!;
          const team = season.team(p.teamId);
          return (
            <li key={p.id} data-top={n === max ? '' : undefined} style={{ ['--c' as string]: team ? teamColor(team) : 'var(--accent)', ['--n' as string]: n / max }}>
              <PlaceLink to={p.place}>
                <PlayerAvatar player={p} size={56} />
                <i><b className="font-logik-extended-bold">{n.toLocaleString('pl-PL', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}</b><RoleIcon role={p.role} className="w-5 h-5" /></i>
                <span>{p.name}</span>
              </PlaceLink>
            </li>
          );
        })}
      </ol>
    </Block>
  );
}

export function GamesBand() {
  const t = useTranslations('v9');
  const season = useSeason();
  const pickem = season.has.pickem;
  const fantasy = season.has.fantasy && season.hasStats;
  const cards = season.has.cards && season.hasStats;
  const n = [pickem, fantasy, cards].filter(Boolean).length;
  if (!n) return null;
  return (
    <div className="sb-games" data-n={n}>
      {pickem && <PickemTeaser />}
      {fantasy && <FantasyTeaser />}
      {cards && <Block title={t('phone.words.cards')} to={{ kind: 'cards' }}><p className="sb-ask font-logik-extended-bold">{t('band.lastCards')}</p><PlaceLink to={{ kind: 'cards' }} aria-label={t('phone.words.cards')} className="block"><CardFan /></PlaceLink></Block>}
    </div>
  );
}

// -- Nagrody, for a tournament with one or two of them -----------------------------------------------

function Prize({ items }: { items: PrizeItem[] }) {
  const cash = items.find((x) => x.money);
  const rest = items.filter((x) => !x.money);
  return (
    <span className="sb-prize">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {rest.map((x) => x.pic && <img key={x.name} src={`/prototype-prizes/${x.pic}.webp`} alt="" draggable={false} />)}
      <span className="font-logik-extended-bold" data-cash={cash ? '' : undefined}>{cash ? cash.name : rest.map((x) => `${x.n ? `${x.n}× ` : ''}${x.name}`).join(', ')}</span>
    </span>
  );
}

export function PrizesBand({ pool }: { pool: PrizePool }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const order = finalOrder(season);
  const alive = season.drawn && !order.length ? stillIn(season) : [];
  return (
    <section className="sb-prizes" data-n={pool.places.length} aria-labelledby="sb-prizes">
      <div className="sb-head"><h2 id="sb-prizes" className="v9-kicker font-logik-extended-bold">{t('start.prizes')}</h2></div>
      <ol>
        {pool.places.map((p, i) => {
          const won = order[p.from - 1];
          return (
            <li key={p.from} data-metal={i ? 'silver' : 'gold'} data-alone={pool.places.length === 1 && !won && !alive.length ? '' : undefined}>
              {pool.places.length > 1 && <span className="sb-mark font-logik-extended-bold">{p.from}</span>}
              <Prize items={p.items} />
              {won ? <PlaceLink to={won.place} className="sb-won"><TeamCrest team={won} size={i ? 56 : 84} /><span className="font-logik-extended-bold">{won.name}</span></PlaceLink>
                : i === 0 && alive.length > 0 ? <span className="sb-race"><span>{alive.slice(0, 16).map((x) => <PlaceLink key={x.id} to={x.place} aria-label={x.name}><TeamCrest team={x} size={alive.length > 8 ? 32 : 44} /></PlaceLink>)}</span><small className="sb-quiet">{t('band.alive', { n: alive.length, all: season.teams.length })}</small></span> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// -- During sign-ups: how it will be played ----------------------------------------------------------

export function FormatBand() {
  const t = useTranslations('v9');
  const season = useSeason();
  const { world } = season;
  const steps = stepsOf(season).filter((s) => s.kind === 'stage' || s.kind === 'bracket' || s.kind === 'final');
  const rows = steps.map((s) => {
    const id = s.id.replace(/:final$/, '');
    const stage = world.stages.find((x) => x.id === id);
    const list = world.matches.filter((m) => m.stageId === id && !m.bye && m.kind !== 'showmatch');
    const last = [...list].sort((a, b) => b.end - a.end);
    const final = last.find((m) => !m.nextWinner && m.side !== 'third_place') ?? last[0];
    const of = s.kind === 'final' ? [final] : list.filter((m) => m !== final || s.kind === 'stage');
    const count = new Map<number, number>();
    for (const m of of) if (m) count.set(m.bestOf, (count.get(m.bestOf) ?? 0) + 1);
    const best = [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 1;
    const size = new Set(list.flatMap((m) => [m.a, m.b]).filter(Boolean)).size;
    const what = s.kind === 'final' ? null : s.rounds ? t('band.rounds', { n: s.rounds }) : s.kind === 'bracket' ? t('links.teams', { n: size }) : world.groups.length > 1 ? t('band.groups', { n: world.groups.length }) : null;
    const from = words(s.start, season.zone);
    const to = words(s.end, season.zone);
    return { id: s.id, name: s.kind === 'final' ? t('stage.final') : stage?.kind === 'swiss' ? 'Swiss' : s.name, line: [what, `BO${best}`].filter(Boolean).join(' · '), when: from.date === to.date ? from.dateLong : from.month === to.month ? `${from.day}–${to.dateLong}` : `${from.dateLong} – ${to.dateLong}` };
  });
  if (!rows.length) return null;
  return (
    <Block title={t('band.format')} to={{ kind: 'rules' }}>
      <ol className="sb-format">{rows.map((r) => <li key={r.id}><b className="font-logik-extended-bold">{r.name}</b><span>{r.line}</span><span className="sb-quiet">{r.when}</span></li>)}</ol>
    </Block>
  );
}
