'use client';

// The top of the screen, as in the game: the live game's two drafts around the clock and the kills;
// before a match, the two crests around its countdown; during registration, its countdown. Also the
// table that stands over everything while T is held, as the game's scoreboard does with Tab.

import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';
import { useNow, useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { HeroWide, TeamCrest } from '../../_shared/pieces/basics';
import { clockText, Countdown, MiniTable, useLiveGame } from '../../_shared/pieces/matches';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { HOUR, words } from '../../_shared/season/time';
import { tablesName } from '../../_shared/season/search';
import { DARK } from './Hud';
import { useMyTeam } from '../../_shared/context';

const HERO = 3;

/** The heroes each side picked in the game that is on (the draft is public once a game runs). */
function useDraft(season: Season, m: SeasonMatch | null, now: number): Map<string, number[]> {
  return useMemo(() => {
    const out = new Map<string, number[]>();
    if (!m) return out;
    const game = season.world.matchById.get(m.id)?.games.find((g) => g.start <= now && g.end > now);
    if (!game) return out;
    const ds = season.world.dataset;
    const idx = ds.games.findIndex((g) => g.id === game.id);
    for (const row of ds.perfs) if (row[0] === idx) out.set(row[2], [...(out.get(row[2]) ?? []), row[HERO] as number]);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new game every few dozen minutes
  }, [season, m?.id, Math.floor(now / 60_000)]);
}

export function useScoreboard(): 'live' | 'next' | 'registration' | null {
  const season = useSeason();
  const now = useNow(60_000);
  if (season.liveMatch) return 'live';
  if (season.registrationOpen) return 'registration';
  const m = season.nextMatch;
  return m?.at && m.a && m.b && m.at - now < 36 * HOUR ? 'next' : null;
}

export function Scoreboard({ compact }: { compact?: boolean }) {
  const t = useTranslations('v4');
  const season = useSeason();
  const now = useNow(1000);
  const kind = useScoreboard();
  const m = kind === 'live' ? season.liveMatch : kind === 'next' ? season.nextMatch : null;
  const game = useLiveGame(m);
  const draft = useDraft(season, kind === 'live' ? m : null, now);
  if (!kind) return null;
  if (kind === 'registration') {
    return (
      <PlaceLink to={{ kind: 'account', tab: 'register' }} className="hud-board hud-press flex items-center gap-3 px-5 h-full text-[14px] font-bold" style={DARK}>
        <span style={{ color: '#e7c35a' }}>{t('ab.register')}</span><Countdown to={season.registration.closes} className="font-logik-extended-bold text-[17px]" />
      </PlaceLink>
    );
  }
  if (!m) return null;
  const a = season.team(m.a);
  const b = season.team(m.b);
  const heroes = (id: string | null) => (id ? draft.get(id) ?? [] : []);
  const kills = game ? (game.radiantId === m.a ? [game.radiantKills, game.direKills] : [game.direKills, game.radiantKills]) : null;
  const w = m.at ? words(m.at, season.zone) : null;
  const side = (team: typeof a, list: number[], right?: boolean) => (
    <span className={`flex items-center gap-[3px] ${right ? 'flex-row-reverse' : ''}`}>
      <TeamCrest team={team} size={compact ? 26 : 32} className="mx-1" />
      {!compact && list.slice(0, 5).map((h, i) => <span key={i} className="relative block overflow-hidden" style={{ width: 44, height: 25 }}><HeroWide heroId={h} width={44} /><span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: right ? '#c0432f' : '#46a641' }} /></span>)}
      {(compact || !list.length) && <span className="max-w-[16vw] truncate text-[13px] font-bold">{compact ? (team?.tag || team?.name.slice(0, 3) || '?').slice(0, 4).toUpperCase() : team?.name}</span>}
    </span>
  );
  return (
    <PlaceLink to={m.place} className="hud-board hud-press flex items-center gap-2 px-3 h-full" style={DARK}>
      {side(a, heroes(m.a))}
      <span className="flex flex-col items-center justify-center px-2 min-w-[96px] leading-none">
        {kind === 'live' ? (
          <>
            <span className="flex items-baseline gap-2 font-logik-extended-bold tabular-nums"><span className="text-[19px] text-[#7fdc7b]">{kills?.[0] ?? m.scoreA}</span><span className="text-[12px] opacity-70">{game ? clockText(game.clock) : `${m.scoreA}:${m.scoreB}`}</span><span className="text-[19px] text-[#ff7b6b]">{kills?.[1] ?? m.scoreB}</span></span>
            <span className="mt-1 text-[11px] tabular-nums opacity-75">{m.scoreA}:{m.scoreB}</span>
          </>
        ) : (
          <>
            <span className="font-logik-extended-bold tabular-nums text-[17px]">{w?.time}</span>
            {m.at && <Countdown to={m.at} className="mt-1 text-[11px] opacity-75" />}
          </>
        )}
      </span>
      {side(b, heroes(m.b), true)}
    </PlaceLink>
  );
}

/** The scoreboard of the season: every table at once. */
export function TableBoard({ open }: { open: boolean }) {
  const season = useSeason();
  const mine = useMyTeam()?.id;
  if (!open || !season.tables.length) return null;
  const n = season.tables.length;
  return (
    <div className="hud-pop fixed left-1/2 top-[8vh] z-[45] -translate-x-1/2 w-[min(96vw,1100px)] max-h-[70vh] overflow-y-auto p-4" style={DARK} role="dialog" aria-label={tablesName(season)}>
      <div className="grid gap-x-8 gap-y-4" style={{ gridTemplateColumns: `repeat(${Math.min(n, 3)}, minmax(0, 1fr))` }}>
        {season.tables.map((x) => <MiniTable key={x.group.id} table={x} rows={x.rows.length} around={mine} title={n > 1} />)}
      </div>
    </div>
  );
}
