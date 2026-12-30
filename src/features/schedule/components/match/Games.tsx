// A match's games side by side, game 1 first: a column per game, the first team above and the second
// below, in the same order of roles, so a player is read across the games. Where the columns do not
// fit (a phone, five games on a small laptop) the results stand in a row and one is open (Series.tsx).

import { ArrowRightLeft, ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { heroImg, heroName } from '@/features/stats';
import type { GameDetail, GameSide, PlayerLine } from '../../domain/match-detail';
import type { MatchWindow } from '../../domain/match-window';
import { SIDES, type Side } from '../../domain/season';
import { gameOn, LiveColumn, Now } from './LiveGame';
import { Crest, playerPlace, ToPlace } from './parts';
import { Face, Hero } from './pictures';
import { PlayerNumbers } from './PlayerNumbers';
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
  const name = p.nickname ?? t('unknown');
  const rest = [{ name: t('lastHits'), value: p.lastHits }, { name: t('heroDamage'), value: short(p.heroDamage) }];
  return (
    <PlayerNumbers label={t('moreNumbers', { name })} rest={rest}>
      <Hero src={p.heroId ? heroImg(p.heroId) ?? null : null} />
      <span className="mx-who">
        <span className="mx-nick">
          <ToPlace view={w.view} to={playerPlace(w, team, p.slug)}>{name}</ToPlace>
          {instead && <ArrowRightLeft className="mx-swap" aria-hidden />}
        </span>
        <span className="mx-sub" data-instead={instead ? '' : undefined}>{instead ?? (p.heroId ? heroName(p.heroId) : '')}</span>
      </span>
      <span className="mx-kda">{p.kills}/{p.deaths}/{p.assists}</span>
      <span className="mx-num mx-more-of">{p.lastHits}</span>
      <span className="mx-num mx-more-of">{short(p.heroDamage)}</span>
      <span className="mx-num">{short(p.towerDamage)}</span>
      <span className="mx-num">{short(p.netWorth)}</span>
    </PlayerNumbers>
  );
}

function Bans({ side }: { side: GameSide }) {
  const t = useTranslations('match');
  if (!side.bans.length) return null;
  return (
    <ul className="mx-bans" aria-label={t('bans')}>
      {/* The name over a banned hero is the style sheet's: there at once, unlike a title. */}
      {side.bans.map((h, i) => <li key={`${h}-${i}`} className="mx-ban" data-name={heroName(h)}><Hero src={heroImg(h) ?? null} alt={heroName(h)} /></li>)}
    </ul>
  );
}

/** One team of a game: its name with its side and who picked first, its bans, then its five under the names of the numbers. */
function TeamHalf({ w, g, side }: { w: MatchWindow; g: GameDetail; side: Side }) {
  const t = useTranslations('match');
  const id = w.m[side] ?? '';
  const team = w.view.season.teams.get(id);
  const played = g[side];
  return (
    <div className="mx-half" data-won={g.winnerTeamId === id ? '' : undefined}>
      <div className="mx-band">
        <Crest team={team} className="mx-tiny" />
        <span className="mx-band-words">
          <span className="mx-team">{team?.name}</span>
          <span className="mx-faction">{t(played.radiant ? 'radiant' : 'dire')}{played.firstPick && <>, {t('firstPick')}</>}</span>
        </span>
        <Bans side={played} />
      </div>
      <div className="mx-heads" aria-hidden>
        <span /><span />
        <span>{t('kda')}</span><span className="mx-more-of">{t('lastHits')}</span><span className="mx-more-of">{t('heroDamage')}</span><span>{t('towerDamage')}</span><span>{t('netWorth')}</span>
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
        <span className="mx-gleft">
          <span className="mx-gname">{t('game', { n: g.number })}</span>
          {g.dotaMatchId !== null && <a className="mx-gsub" href={`https://www.opendota.com/matches/${g.dotaMatchId}`} target="_blank" rel="noopener noreferrer">{t('openDota')}<ExternalLink aria-hidden /></a>}
        </span>
        <span className="mx-gmid">
          <span className="mx-kills" data-tip={t('kills')}><span className="sr-only">{t('kills')}: </span><Kills w={w} g={g} /></span>
          {g.durationSeconds !== null && <span className="mx-gtime">{clock(g.durationSeconds)}</span>}
        </span>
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
  const now = gameOn(w, games);
  const columns = games.map((g) => ({ id: g.id, name: t('game', { n: g.number }), result: <Kills w={w} g={g} />, column: <Column w={w} g={g} /> }));
  if (now) columns.push({ id: 'now', name: t('game', { n: now }), result: <Now />, column: <LiveColumn w={w} n={now} /> });
  return <Series label={t('gamesOf')} games={columns} />;
}
