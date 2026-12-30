'use client';

// Below Start's first screen: one band for every place of the navigation, each a door to its place and each drawn
// its own way (WP-91): the member's team, the caster's work, one team, the record beaten last, the games side by
// side, and the prizes when there are only one or two. A teaser shows a little and leaves the rest to its page.

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useState } from 'react';
import { CHAMFER_CLIP as CHAMFER } from '@/components/ui/chamfer';
import { rankPlayers } from '@/features/stats/domain/rank';
import { cn } from '@/lib/utils';
import { HeroRender } from '@/components/stats-lab/kit';
import { useNow, usePersona, useSeason } from '../../../_shared/context';
import { teamColor } from '../../../_shared/fixtures/crests';
import type { PrizeItem, PrizePool } from '../../../_shared/fixtures/prizes';
import { PICK_SHARES } from '../../../_shared/fixtures/startGames';
import { PlaceLink } from '../../../_shared/nav';
import { HeroWide, PlayerAvatar, TeamCrest } from '../../../_shared/pieces/basics';
import { useCastable } from '../../../_shared/pieces/casters';
import { CrestFill } from '../../../_shared/pieces/crestTile';
import { MatchRow } from '../../../_shared/pieces/matches';
import { RoleIcon } from '../../../_shared/pieces/team';
import type { Place } from '../../../_shared/places';
import { fantasyRounds, pickemLock, roundScores } from '../../../_shared/season/games';
import { finalOrder } from '../../../_shared/season/prizeRace';
import { words } from '../../../_shared/season/time';
import { ROLES } from '../../../_shared/season/world';
import { MY_TEAM } from '../model';
import type { Moment } from '../moment/model';
import { startRecords } from '../startRecords';
import { useTasks, type Task } from '../tasks';
import { BigText } from './BigText';
import './bands.css';

const CardFan = dynamic(() => import('./CardFan'), { ssr: false, loading: () => <div className="sb-fan" style={{ height: 288 }} /> });

/** A part of Start that opens its place wherever it is clicked. What has a door of its own inside (a match, a
 * button) carries `sb-door` (or is a match row) and stands above that link. */
export function Area({ to, label, children, className }: { to: Place; label: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('sb-area', className)} aria-label={label}>
      <PlaceLink to={to} className="sb-area-link" aria-label={label} />
      <div className="sb-area-in">{children}</div>
    </section>
  );
}

const Play = ({ to, children }: { to: Place; children: React.ReactNode }) => <PlaceLink to={to} className="sb-door sb-play font-logik-extended-bold" style={{ clipPath: CHAMFER }}>{children}</PlaceLink>;

/** "3–1", with the draws between when there are any. */
const recordText = (r: { w: number; d: number; l: number }) => (r.d ? `${r.w}–${r.d}–${r.l}` : `${r.w}–${r.l}`);

// -- Moja drużyna ------------------------------------------------------------------------------------

const NO_FORM = { W: 'wygrana', D: 'remis', L: 'porażka' } as const;

/** What a member needs now: how the team stands, what is to be done and until when, the next rival, their own play. */
export function MyTeamBand({ moment }: { moment: Moment | null }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const persona = usePersona();
  const now = useNow(30_000);
  const tasks = useTasks();
  const team = persona.team;
  const me = useMemo(() => {
    const p = persona.player && season.hasStats ? season.model.playerById.get(persona.player.id) : undefined;
    if (!p?.games) return null;
    const same = rankPlayers(season.model, 'score', 'avg', 1).filter((r) => r.player.role === p.role && Number.isFinite(r.value));
    const i = same.findIndex((r) => r.player.id === p.id);
    return i < 0 ? null : { place: i + 1, of: same.length, value: same[i].value, heroes: p.heroes.filter((h) => h.heroId).slice(0, 3) };
  }, [persona.player, season]);
  if (!team) return null;
  const open = tasks.list.filter((x) => !x.done).slice(0, 3);
  const next = season.drawn ? season.nextOf(team.id) : null;
  const opp = next ? season.opponent(next, team.id) : null;
  // The first screen already says when the member's own match is: here only against whom, and what they play.
  const shown = moment?.kind === 'next' && moment.ours || moment?.kind === 'live' && next?.id === moment.match.id;
  const at = next?.at ? words(next.at, season.zone) : null;
  const until = next && !next.at && next.deadline ? words(next.deadline, season.zone) : null;
  const rivals = opp && season.hasStats ? (season.model.teamById.get(opp.id)?.heroPicks ?? []).filter((h) => h.heroId).slice(0, 5) : [];
  const r = season.recordOfTeam(team.id);
  const form = season.matchesOf(team.id).filter((m) => m.status === 'done').sort((a, b) => a.end - b.end).slice(-5).map((m) => season.resultFor(m, team.id)).filter((x) => x !== null);
  const rank = (id: string) => (season.phase === 'stage' ? t('band.place', { n: season.rankOf(id) }) : null);
  const nameOf = (x: Task) => (x.id === 'roster' && !x.match ? t('desk.rosterRound', { round: x.round ?? '' })
    : x.id === 'availability' || x.id === 'squad' ? t(`desk.${x.id}`) : t(`desk.${x.id}`, { team: (x.match && season.opponent(x.match, team.id)?.name) ?? '' }));
  return (
    <section className="sb-mine" style={{ ['--c' as string]: teamColor(team) }} aria-label={t('phone.words.myteam')}>
      <PlaceLink to={MY_TEAM} className="sb-mine-team">
        <TeamCrest team={team} size={96} />
        <span className="min-w-0">
          <b className="font-logik-extended-bold">{team.name}</b>
          {season.drawn && <span className="sb-mine-rank">{[rank(team.id), recordText(r)].filter(Boolean).join(' · ')}</span>}
          {form.length > 0 && <span className="sb-form">{form.map((x, i) => <i key={i} data-r={x} title={NO_FORM[x]}>{x === 'W' ? 'W' : x === 'L' ? 'P' : 'R'}</i>)}</span>}
        </span>
      </PlaceLink>
      {(open.length > 0 || tasks.list.length > 0) && (
        <PlaceLink to={MY_TEAM} className="sb-mine-cell">
          <small>{open.length ? t('band.todo') : t('desk.allDone')}</small>
          {open.map((x) => {
            const due = x.due ? words(x.due, season.zone) : null;
            return <span key={`${x.id}${x.match?.id ?? ''}`} className="sb-todo"><b>{nameOf(x)}</b>{due && <span className="sb-quiet" data-late={x.due! < now ? '' : undefined}>{x.due! < now ? t('desk.late') : `${due.weekday} ${due.date}, ${due.time}`}</span>}</span>;
          })}
        </PlaceLink>
      )}
      {next && opp && (
        <PlaceLink to={{ kind: 'prep', pair: [team.slug, opp.slug] }} className="sb-mine-cell">
          <small>{t('band.rival')}</small>
          <span className="sb-rival"><TeamCrest team={opp} size={52} /><span className="min-w-0"><b>{opp.name}</b>
            <span className="sb-quiet">{[rank(opp.id), recordText(season.recordOfTeam(opp.id))].filter(Boolean).join(' · ')}</span>
            {!shown && <span className="sb-quiet">{at ? `${at.weekday} ${at.dateLong}, ${at.time}` : until ? t('band.playUntil', { date: until.dateLong }) : t('hero.noTime')}</span>}
          </span></span>
          {rivals.length > 0 && <span className="sb-heroes">{rivals.map((h) => <span key={h.heroId}><HeroWide heroId={h.heroId} width={58} /><small>{h.games}×</small></span>)}</span>}
        </PlaceLink>
      )}
      {me && persona.player && (
        <PlaceLink to={persona.player.place} className="sb-mine-cell">
          <small>{t('band.you')}</small>
          <span className="sb-you"><PlayerAvatar player={persona.player} size={52} /><span><b className="font-logik-extended-bold">{me.value.toFixed(1)}</b><span className="sb-quiet">{t('band.perGame')}</span></span>
            <span><b className="font-logik-extended-bold">{me.place}.</b><span className="sb-quiet">{t('band.onRole', { n: me.of })}</span></span></span>
        </PlaceLink>
      )}
      {!season.drawn && (
        <PlaceLink to={MY_TEAM} className="sb-mine-cell sb-mine-squad">
          <small>{t('desk.squadTitle')}</small>
          <span className="sb-squad">{team.players.filter((p) => !p.substitute).map((p) => <span key={p.id}><PlayerAvatar player={p} size={52} /><span>{p.name}</span></span>)}</span>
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
    <Area to={{ kind: 'caster' }} label={t('band.noCaster')}>
      <p className="sb-ask font-logik-extended-bold !mb-2">{t('band.noCasterN', { n: free.length })}</p>
      <div className="v9-results">{free.slice(0, 4).map((m) => <MatchRow key={m.id} match={m} showDay className="sb-match" />)}</div>
    </Area>
  );
}

// -- Drużyny: one team, another at every visit -------------------------------------------------------

export function TeamCard() {
  const t = useTranslations('v9');
  const season = useSeason();
  const reg = !season.drawn;
  const teams = reg ? season.signedUp : season.teams;
  const [dice, setDice] = useState<number | null>(null);
  useEffect(() => setDice(Math.random()), []);
  if (!teams.length || dice === null) return <div className="sb-team" />;
  const team = teams[Math.floor(dice * teams.length)];
  const r = season.recordOfTeam(team.id);
  const five = team.players.filter((p) => !p.substitute).slice(0, 5);
  const line = reg ? null : [season.champion?.id === team.id ? t('start.champion') : season.phase === 'stage' ? t('band.place', { n: season.rankOf(team.id) }) : null, r.w + r.d + r.l ? recordText(r) : null].filter(Boolean).join(' · ');
  return (
    <Area to={team.place} label={team.name} className="sb-team-area">
      <div className="sb-team" style={{ ['--c' as string]: teamColor(team) }}>
        <span aria-hidden className="sb-team-tile"><CrestFill team={team} w={200} h={236} big /></span>
        <div className="sb-team-text">
          <span className="sb-team-name"><BigText text={team.name} max={40} lines={2} valign="middle" style={{ color: '#fff' }} /></span>
          {line && <span className="sb-team-line">{line}</span>}
          <ul>{five.map((p) => <li key={p.id}><PlayerAvatar player={p} size={48} /><span>{p.name}</span></li>)}</ul>
        </div>
      </div>
    </Area>
  );
}

// -- Statystyki: the record beaten last --------------------------------------------------------------

export function RecordCard() {
  const t = useTranslations('v9');
  const season = useSeason();
  const [r] = startRecords(season, 1);
  if (!r) return null;
  const h = r.holder;
  return (
    <Area to={{ kind: 'stats-page', id: 'rekordy' }} label={t('start.records')}>
      <div className="sb-rec">
        <span aria-hidden className="sb-rec-hero"><span><HeroRender heroId={r.heroId} sizes="500px" style={{ objectPosition: '50% 0' }} /></span></span>
        <div>
          <p className="sb-ask font-logik-extended-bold !mb-0">{t('band.newRecord')}</p>
          <p className="sb-rec-value font-logik-extended-bold">{r.text}</p>
          <p className="sb-rec-label">{r.label}</p>
          <div className="sb-holder">
            {h.kind === 'team' ? <TeamCrest team={h.team} size={40} /> : <PlayerAvatar player={{ name: h.name, avatar: h.avatar }} size={40} />}
            <span><b>{h.name}</b><span className="sb-quiet">{[r.opponent ? `${t('start.recordVs')} ${r.opponent.name}` : null, words(r.at, season.zone).dateLong].filter(Boolean).join(' · ')}</span></span>
          </div>
        </div>
      </div>
    </Area>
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
  const open = Number.isFinite(lock) && lock > now;
  const won = season.champion?.id;
  if (won && !teams.some((x) => x.id === won)) teams[teams.length - 1] = season.champion!;
  return (
    <Area to={{ kind: 'pickem' }} label={t('phone.words.pickem')} className="sb-game">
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
      <div className="sb-game-foot"><Play to={{ kind: 'pickem' }}>{open ? t('band.play') : t('band.see')}</Play>{open && <span className="sb-quiet">{t('band.lock', { date: at.dateLong, time: at.time })}</span>}</div>
    </Area>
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
    <Area to={{ kind: 'fantasy' }} label={t('phone.words.fantasy')} className="sb-game">
      <p className="sb-ask font-logik-extended-bold">{t('band.bestFive')}</p>
      <ol className="sb-five">
        {five.map((p) => {
          const n = found.scores.get(p.id)!;
          const team = season.team(p.teamId);
          return (
            <li key={p.id} data-top={n === max ? '' : undefined} style={{ ['--c' as string]: team ? teamColor(team) : 'var(--accent)', ['--n' as string]: n / max }}>
              <div>
                <PlayerAvatar player={p} size={56} />
                <i><b className="font-logik-extended-bold">{n.toLocaleString('pl-PL', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}</b><RoleIcon role={p.role} className="w-5 h-5" /></i>
                <span>{p.name}</span>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="sb-game-foot"><Play to={{ kind: 'fantasy' }}>{season.phase === 'over' ? t('band.see') : t('band.play')}</Play><span className="sb-quiet">{found.r.label}</span></div>
    </Area>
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
      {cards && <Area to={{ kind: 'cards' }} label={t('phone.words.cards')} className="sb-game"><p className="sb-ask font-logik-extended-bold">{t('band.lastCards')}</p><CardFan /><div className="sb-game-foot"><Play to={{ kind: 'cards' }}>{t('band.play')}</Play></div></Area>}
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
  const order = finalOrder(useSeason());
  return (
    <section className="sb-prizes" aria-label={t('start.prizes')}>
      {pool.places.map((p, i) => {
        const won = order[p.from - 1];
        return (
          <div key={p.from} data-metal={i ? 'silver' : 'gold'}>
            <span className="sb-mark font-logik-extended-bold">{p.from}</span>
            <Prize items={p.items} />
            {won && <PlaceLink to={won.place} className="sb-won"><TeamCrest team={won} size={32} /><span>{won.name}</span></PlaceLink>}
          </div>
        );
      })}
    </section>
  );
}
