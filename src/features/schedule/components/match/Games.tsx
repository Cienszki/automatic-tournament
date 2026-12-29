// A match's games side by side, game 1 first: a column per game, the first team above and the second
// below, in the same order of roles, so a player is read across the games. Where the columns do not
// fit (a phone, five games on a small laptop) the results stand in a row and one is open (Series.tsx).

import { ArrowRightLeft, ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { heroImg, heroName } from '@/features/stats';
import type { GameDetail, GameSide, PlayerLine } from '../../domain/match-detail';
import type { MatchWindow } from '../../domain/match-window';
import { SIDES, type Side } from '../../domain/season';
import { Crest, playerPlace, ToPlace } from './parts';
import { Face, Hero } from './pictures';
import { Series } from './Series';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
/** "25.4k": as Dota and its statistics write thousands. */
const short = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

const tone = (g: GameDetail, teamId: string | null) => (g.winnerTeamId === null ? undefined : g.winnerTeamId === teamId ? 'won' : 'lost');

function Kills({ w: { m }, g }: { w: MatchWindow; g: GameDetail }) {
  return <><span data-tone={tone(g, m.a)}>{g.a.kills}</span><span className="mx-colon">:</span><span data-tone={tone(g, m.b)}>{g.b.kills}</span></>;
}

function PlayerRow({ w, team, p }: { w: MatchWindow; team: string; p: PlayerLine }) {
  const t = useTranslations('match');
  const instead = p.role === 'standin' && p.replaces ? t('replaces', { name: p.replaces }) : null;
  return (
    <li className="mx-row">
      <Hero src={p.heroId ? heroImg(p.heroId) ?? null : null} />
      <span className="mx-who">
        <span className="mx-nick">
          <ToPlace view={w.view} to={p.role === 'registered' ? playerPlace(team, p.steamId64) : null}>{p.nickname ?? t('unknown')}</ToPlace>
          {instead && <ArrowRightLeft className="mx-swap" aria-hidden />}
        </span>
        <span className="mx-sub" data-instead={instead ? '' : undefined}>{instead ?? (p.heroId ? heroName(p.heroId) : '')}</span>
      </span>
      <span className="mx-kda">{p.kills}/{p.deaths}/{p.assists}</span>
      <span className="mx-num mx-wide">{p.lastHits}</span>
      <span className="mx-num mx-wide">{short(p.heroDamage)}</span>
      <span className="mx-num mx-tower">{short(p.towerDamage)}</span>
      <span className="mx-num">{short(p.netWorth)}</span>
    </li>
  );
}

function Bans({ side }: { side: GameSide }) {
  const t = useTranslations('match');
  if (!side.bans.length) return null;
  return (
    <span className="mx-bans">
      <span className="mx-bans-word">{t('bans')}</span>
      {side.bans.map((h, i) => <span key={`${h}-${i}`} className="mx-ban" title={heroName(h)}><Hero src={heroImg(h) ?? null} alt={heroName(h)} /></span>)}
    </span>
  );
}

function TeamHalf({ w, g, side }: { w: MatchWindow; g: GameDetail; side: Side }) {
  const t = useTranslations('match');
  const id = w.m[side] ?? '';
  const team = w.view.season.teams.get(id);
  const played = g[side];
  return (
    <div className="mx-half">
      <div className="mx-heads" aria-hidden>
        <span /><span />
        <span>{t('kda')}</span><span className="mx-wide">{t('lastHits')}</span><span className="mx-wide">{t('heroDamage')}</span><span className="mx-tower">{t('towerDamage')}</span><span>{t('netWorth')}</span>
      </div>
      <div className="mx-band" data-won={g.winnerTeamId === id ? '' : undefined}>
        <Crest team={team} className="mx-tiny" />
        <span className="mx-team">{team?.name}</span>
        <span className="mx-faction">{t(played.radiant ? 'radiant' : 'dire')}</span>
        <Bans side={played} />
      </div>
      <ul className="mx-five">{played.players.map((p) => <PlayerRow key={p.steamId64} w={w} team={id} p={p} />)}</ul>
    </div>
  );
}

function Column({ w, g }: { w: MatchWindow; g: GameDetail }) {
  const t = useTranslations('match');
  const mvp = w.mvps.get(g.id);
  return (
    <>
      <header className="mx-ghead">
        <span className="min-w-0">
          <span className="mx-gname">{t('game', { n: g.number })}</span>
          <span className="mx-gsub">
            {g.durationSeconds !== null && <span className="tabular-nums">{clock(g.durationSeconds)}</span>}
            {g.dotaMatchId !== null && <a href={`https://www.opendota.com/matches/${g.dotaMatchId}`} target="_blank" rel="noopener noreferrer">{t('openDota')}<ExternalLink aria-hidden /></a>}
          </span>
        </span>
        <span className="mx-kills"><Kills w={w} g={g} /><span className="mx-kills-word">{t('kills')}</span></span>
        {mvp ? <span className="mx-mvp"><span><span className="mx-mvp-name">{mvp.name}</span><span className="mx-mvp-word">{t('mvp')}</span></span><Face name={mvp.name} src={mvp.avatarUrl} /></span> : <span />}
      </header>
      <div className="mx-halves">{SIDES.map((s) => <TeamHalf key={s} w={w} g={g} side={s} />)}</div>
    </>
  );
}

/** The games that were played; one given up is said under the fixture. */
export const playedGames = (w: MatchWindow): GameDetail[] => w.detail.games.filter((g) => !g.forfeit);

export function Games({ w, games }: { w: MatchWindow; games: readonly GameDetail[] }) {
  const t = useTranslations('match');
  return (
    <Series label={t('gamesOf')} games={games.map((g) => ({
      id: g.id, name: t('game', { n: g.number }), result: <Kills w={w} g={g} />, column: <Column w={w} g={g} />,
    }))} />
  );
}
