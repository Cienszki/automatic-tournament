'use client';

// The people parts of the match dialog: the draft penalties of the teams, the stand-ins of a
// finished match, and the rosters of one still to be played, with the stand-ins beside the players
// they replace.

import { ArrowRightLeft, Eye, Gavel, HandHelping, Shield, Sparkles, Swords, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PenaltyLine, Position, RosterPlayer, RosterStandin, StandinLine } from '../domain/match-detail';
import { DRAFT_PENALTY_SECONDS } from '../domain/penalties';
import type { Card } from '../domain/schedule';
import { useSchedule } from './schedule-context';
import { useTeamNames } from './MatchSummary';

const ROLE_ICONS: Record<Position, LucideIcon> = {
  carry: Swords, mid: Sparkles, offlane: Shield, soft_support: HandHelping, hard_support: Eye,
};

export function MatchPenalties({ card, penalties }: { card: Card; penalties: PenaltyLine[] }) {
  const t = useTranslations('matchDialog');
  const names = useTeamNames(card);
  return (
    <div className="mb-8">
      <h4 className="mb-2 font-logik-extended-bold text-xs uppercase tracking-widest text-white/40">{t('penalties')}</h4>
      <div className="space-y-2">
        {penalties.map((p, i) => (
          <div key={i} className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2">
            <Gavel className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            <div className="text-xs leading-snug">
              <p className="font-logik-extended-bold">
                {t('penalty', {
                  team: names.of(p.teamId), level: p.level, seconds: DRAFT_PENALTY_SECONDS[p.level],
                  scope: p.games.length ? 'games' : 'series', games: p.games.join(', '),
                })}
              </p>
              {p.reason && <p className="mt-0.5 opacity-70">{t('penaltyReason', { reason: p.reason })}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** "Gra 1, Gra 3", or null when a stand-in plays the whole series. */
function useGameList() {
  const t = useTranslations('matchDialog');
  return (games: number[]) => (games.length ? games.map((number) => t('game', { number })).join(', ') : null);
}

export function MatchStandins({ standins }: { standins: StandinLine[] }) {
  const t = useTranslations('matchDialog');
  const { teams } = useSchedule();
  const gameList = useGameList();
  return (
    <div className="mt-6 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
      <p className="mb-3 flex items-center gap-2 font-logik-extended-bold text-xs uppercase tracking-widest text-blue-400/70">
        <ArrowRightLeft className="h-3 w-3" />{t('standins')}
      </p>
      <div className="space-y-2">
        {standins.map((s, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-white/30">{teams[s.teamId]?.name ?? t('noTeam')}:</span>
            <span className="font-medium text-blue-400">{s.nickname}</span>
            {s.replaces && <span className="text-white/50">{t('standinFor', { player: s.replaces })}</span>}
            <span className="text-white/30">({gameList(s.games) ?? t('wholeSeries')})</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MatchRosters({ card, rosters }: { card: Card; rosters: { a: RosterPlayer[]; b: RosterPlayer[] } }) {
  const names = useTeamNames(card);
  if (!rosters.a.length && !rosters.b.length) return null;
  return (
    <div className="grid grid-cols-1 divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
      {(['a', 'b'] as const).map((side) => (
        <div key={side} className="min-w-0 p-4">
          <p className="mb-3 truncate font-logik-extended-bold text-[11px] uppercase tracking-widest text-[var(--tournament-section-header)]" title={names[side]}>{names[side]}</p>
          <Roster players={rosters[side]} />
        </div>
      ))}
    </div>
  );
}

function Roster({ players }: { players: RosterPlayer[] }) {
  const t = useTranslations('matchDialog');
  if (!players.length) return <p className="text-xs italic text-white/20">{t('noData')}</p>;
  return (
    <div className="space-y-2">
      {players.map((player, i) => {
        const Icon = player.position ? ROLE_ICONS[player.position] : null;
        return (
          <div key={i} className="flex items-start gap-2.5 text-xs">
            <span className="mt-0.5 h-3.5 w-3.5 shrink-0">{Icon && <Icon className="h-3.5 w-3.5" />}</span>
            <PlayerAndStandins player={player} />
          </div>
        );
      })}
    </div>
  );
}

const NAME = 'truncate font-medium uppercase tracking-wide';
const mmr = (value: number | null) => (value === null ? null : <span className="shrink-0 opacity-40">({value})</span>);

/** A stand-in for the whole series stands beside the player; stand-ins for single games below. */
function PlayerAndStandins({ player }: { player: RosterPlayer }) {
  const [first] = player.standins;
  const whole = player.standins.length === 1 && first.games.length === 0;
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className={NAME} title={player.nickname}>{player.nickname}</span>
        {mmr(player.mmr)}
        {whole && <Standin standin={first} />}
      </div>
      {!whole && player.standins.map((s, i) => <div key={i} className="pl-3"><Standin standin={s} /></div>)}
    </div>
  );
}

function Standin({ standin }: { standin: RosterStandin }) {
  const gameList = useGameList();
  const games = gameList(standin.games);
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-[var(--tournament-heading)]">
      {games && <span className="shrink-0 text-[10px] uppercase tracking-wide opacity-70">{games}</span>}
      <span className="shrink-0 text-white/25">→</span>
      <span className={NAME} title={standin.nickname}>{standin.nickname}</span>
      {mmr(standin.mmr)}
    </span>
  );
}
