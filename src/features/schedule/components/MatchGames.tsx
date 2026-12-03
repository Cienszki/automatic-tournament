'use client';

// The games of a finished match: length, winner, link, and both sides' players.

import { ExternalLink, Trophy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { GameDetail, PlayerLine } from '../domain/match-detail';
import type { Card } from '../domain/schedule';
import { useTeamNames } from './MatchSummary';

/** "34:07" */
export const duration = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function MatchGames({ card, games }: { card: Card; games: GameDetail[] }) {
  const t = useTranslations('matchDialog');
  if (games.length === 0) {
    return (
      <p className="flex items-center justify-center gap-2 py-4 text-center text-sm text-white/20"><Trophy className="h-4 w-4" />{t('noGames')}</p>
    );
  }
  return <div className="space-y-6">{games.map((game) => <Game key={game.number} card={card} game={game} />)}</div>;
}

function Game({ card, game }: { card: Card; game: GameDetail }) {
  const winner = game.winnerTeamId === null ? null : game.winnerTeamId === card.a ? 'a' : 'b';
  return (
    <section data-game={game.number} className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
      <GameHeader card={card} game={game} winner={winner} />
      {(game.a.length > 0 || game.b.length > 0) && (
        <div className="grid grid-cols-1 divide-y divide-white/10 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <GameSide card={card} side="a" players={game.a} winner={winner} />
          <GameSide card={card} side="b" players={game.b} winner={winner} />
        </div>
      )}
    </section>
  );
}

function GameHeader({ card, game, winner }: { card: Card; game: GameDetail; winner: 'a' | 'b' | null }) {
  const t = useTranslations('matchDialog');
  const names = useTeamNames(card);
  const team = (side: 'a' | 'b') => (
    <span className={`font-logik-extended-bold ${winner === side ? 'text-[var(--accent)]' : ''}`}>{winner === side ? `★ ${names[side]}` : names[side]}</span>
  );
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-3 text-xs">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <span className="font-logik-extended-bold uppercase tracking-widest">{t('game', { number: game.number })}</span>
        {game.forfeit ? (
          <span className="rounded-full border border-orange-500/30 bg-orange-500/20 px-2 py-0.5 text-orange-400">{t('walkover')}</span>
        ) : game.durationSeconds !== null && (
          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono">{duration(game.durationSeconds)}</span>
        )}
        {team('a')}<span>{t('versus')}</span>{team('b')}
      </div>
      {game.dotaMatchId !== null && (
        <a href={`https://www.opendota.com/matches/${game.dotaMatchId}`} target="_blank" rel="noopener noreferrer" className="flex shrink-0 items-center gap-1.5 transition-opacity hover:opacity-70">
          OpenDota<ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}

function GameSide({ card, side, players, winner }: { card: Card; side: 'a' | 'b'; players: PlayerLine[]; winner: 'a' | 'b' | null }) {
  const t = useTranslations('matchDialog');
  const names = useTeamNames(card);
  return (
    <div className={`min-w-0 p-3 ${winner === side ? '' : 'opacity-60'}`}>
      <div className="mb-2 flex items-center gap-1.5 text-xs">
        <span className="truncate font-logik-extended-bold uppercase tracking-wide text-[var(--tournament-section-header)]" title={names[side]}>{names[side]}</span>
        {winner === side && <span className="ml-auto shrink-0 text-[var(--accent)]">✓ {t('win')}</span>}
      </div>
      <div className="space-y-1">
        {players.map((player) => <Player key={player.steamId64} player={player} />)}
        {players.length === 0 && <p className="text-xs italic text-white/20">{t('noData')}</p>}
      </div>
    </div>
  );
}

const ROLE_COLOR: Record<PlayerLine['role'], string> = {
  registered: 'text-[var(--tournament-primary-text)]', standin: 'text-[var(--tournament-heading)]', guest: 'text-[var(--tournament-secondary-text)]',
};

function Player({ player }: { player: PlayerLine }) {
  const t = useTranslations('matchDialog');
  const name = player.nickname ?? t('unknownPlayer', { id: player.steamId64 });
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <div className={`flex min-w-0 flex-1 flex-col ${ROLE_COLOR[player.role]}`}>
        <span className="flex min-w-0 items-baseline gap-1">
          <span className="truncate font-medium uppercase tracking-wide" title={name}>{name}</span>
          {player.mmr !== null && <span className="shrink-0 text-[10px] opacity-40">({player.mmr})</span>}
        </span>
        {player.replaces && <span className="truncate text-[10px] opacity-50" title={player.replaces}>{t('standinFor', { player: player.replaces })}</span>}
        {player.hero && <span className="truncate text-[10px] opacity-40" title={player.hero}>{player.hero}</span>}
      </div>
      <span className="flex shrink-0 flex-col items-end gap-0.5 font-mono">
        <span>{player.kills}<span className="opacity-20">/</span>{player.deaths}<span className="opacity-20">/</span>{player.assists}</span>
        {player.gpm > 0 && <span className={`text-[10px] opacity-40 ${ROLE_COLOR[player.role]}`}>{t('perMinute', { gpm: String(player.gpm), xpm: String(player.xpm) })}</span>}
      </span>
    </div>
  );
}
