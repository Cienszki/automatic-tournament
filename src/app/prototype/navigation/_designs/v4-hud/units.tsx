'use client';

// What is selected and what it can do. The place decides the unit (a team page selects that team,
// a player that player, a match that match; everything else is the tournament), and the unit decides
// its abilities, its bars and its numbers.

import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';
import { useTournament } from '@/context/TournamentContext';
import { useNow, usePersona, useSeason } from '../../_shared/context';
import { useNav } from '../../_shared/nav';
import { samePlace, type Place } from '../../_shared/places';
import { HeroIcon, TeamCrestIcon } from './bits';
import { statsPlayer, statsTeam, scoreOf } from '../../_shared/pieces/team';
import { tablesName } from '../../_shared/season/search';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import type { Player, Team } from '../../_shared/season/world';
import { clockText } from '../../_shared/pieces/matches';
import { DAY } from '../../_shared/season/time';
import { ABILITY, abilityIcon } from './icons';

export interface Ability {
  id: string;
  key: string;
  label: string;
  icon: string | React.ReactNode;
  to?: Place;
  query?: Record<string, string | null>;
  href?: string;
  cooldown?: { from: number; to: number } | null;
  ready?: boolean;
  ultimate?: boolean;
  charge?: string | number | null;
  tip?: 'schedule' | 'table' | 'teams' | 'ultimate' | 'bracket' | null;
}

export type UnitKind = 'tournament' | 'team' | 'mine' | 'player' | 'match';
export interface Unit {
  id: string;
  kind: UnitKind;
  name: string;
  team: Team | null;
  player: Player | null;
  match: SeasonMatch | null;
  level: number | null;
  xp: number | null;
  hp: { a: number; b: number; unit: string } | null;
  mana: { a: number; b: number; unit: string } | null;
  stats: { k: string; v: string }[];
  abilities: Ability[];
}

const KEYS = ['q', 'w', 'e', 'r', 'd', 'f', 'g', 'h'];
const keyed = (list: Omit<Ability, 'key'>[]): Ability[] => list.slice(0, KEYS.length).map((a, i) => ({ ...a, key: KEYS[i] }));

function tournamentAbilities(season: Season, t: ReturnType<typeof useTranslations>, persona: ReturnType<typeof usePersona>, now: number): Omit<Ability, 'key'>[] {
  const { has } = season;
  const list: Omit<Ability, 'key'>[] = [];
  list.push({ id: 'schedule', label: t('ab.schedule'), icon: abilityIcon(ABILITY.schedule), to: { kind: 'schedule' }, charge: season.today.length || null, tip: 'schedule' });
  list.push(has.lan
    ? { id: 'swiss', label: t('ab.swiss'), icon: abilityIcon(ABILITY.swiss), to: { kind: 'swiss' }, tip: 'table' }
    : { id: 'tables', label: tablesName(season), icon: abilityIcon(ABILITY.tables), to: { kind: 'tables' }, charge: persona.team ? (season.rankOf(persona.team.id) < 900 ? season.rankOf(persona.team.id) : null) : null, tip: 'table' });
  list.push({ id: 'teams', label: t('ab.teams'), icon: abilityIcon(ABILITY.teams), to: { kind: 'teams' }, charge: season.teams.length, tip: 'teams' });
  // The ultimate: whatever matters now.
  if (season.registrationOpen && !persona.team) list.push({ id: 'ult', label: t('ab.register'), icon: abilityIcon(ABILITY.register), to: { kind: 'account', tab: 'register' }, ultimate: true, ready: true, tip: 'ultimate' });
  else if (season.liveMatch) list.push({ id: 'ult', label: t('ab.live'), icon: abilityIcon(ABILITY.match), to: season.liveMatch.place, ultimate: true, ready: true, tip: 'ultimate' });
  else if (season.champion) list.push({ id: 'ult', label: t('ab.champion'), icon: <TeamCrestIcon team={season.champion} />, to: season.champion.place, ultimate: true, ready: true, tip: 'ultimate' });
  else if (season.nextMatch) {
    const m = season.nextMatch;
    const from = season.results[0]?.end ?? Math.min(now, (m.at ?? now) - DAY);
    list.push({ id: 'ult', label: t('ab.next'), icon: abilityIcon(ABILITY.match), to: m.place, ultimate: true, cooldown: m.at ? { from, to: m.at } : null, tip: 'ultimate' });
  } else list.push({ id: 'ult', label: t('ab.schedule'), icon: abilityIcon(ABILITY.match), to: { kind: 'schedule' }, ultimate: true });
  if (has.lan) list.push({ id: 'lan', label: t('ab.lan'), icon: abilityIcon(ABILITY.lan), to: { kind: 'lan' }, tip: 'bracket' });
  else if (has.bracket) list.push({ id: 'bracket', label: t('ab.bracket'), icon: abilityIcon(ABILITY.bracket), to: { kind: 'bracket' }, tip: 'bracket' });
  if (has.cards) list.push({ id: 'cards', label: t('ab.cards'), icon: abilityIcon(ABILITY.cards), to: { kind: 'cards' } });
  if (has.pickem) list.push({ id: 'pickem', label: t('ab.pickem'), icon: abilityIcon(ABILITY.pickem), to: { kind: 'pickem' } });
  if (has.fantasy) list.push({ id: 'fantasy', label: t('ab.fantasy'), icon: abilityIcon(ABILITY.fantasy), to: { kind: 'fantasy' } });
  return list;
}

function prepOf(season: Season, team: Team): Place | null {
  const next = season.nextOf(team.id);
  const opp = next && season.opponent(next, team.id);
  return opp ? { kind: 'prep', pair: [team.slug, opp.slug] } : null;
}

function teamUnit(season: Season, team: Team, t: ReturnType<typeof useTranslations>, mine: boolean): Unit {
  const x = statsTeam(season, team.id);
  const rec = season.recordOfTeam(team.id);
  const next = season.nextOf(team.id);
  const prep = prepOf(season, team);
  const kda = x && x.games.length ? `${x.avg.kills.toFixed(0)}` : '–';
  const abilities: Omit<Ability, 'key'>[] = mine
    ? [
      { id: 'a-matches', label: t('ab.matches'), icon: abilityIcon(ABILITY.matches), to: { kind: 'account', tab: 'matches' } },
      { id: 'a-roster', label: t('ab.roster'), icon: abilityIcon(ABILITY.roster), to: { kind: 'account', tab: 'roster' } },
      { id: 'a-avail', label: 'Dostępność', icon: abilityIcon(ABILITY.schedule), to: { kind: 'account', tab: 'availability' } },
    ]
    : [
      { id: 't-matches', label: t('ab.matches'), icon: abilityIcon(ABILITY.matches), to: team.place, query: { tab: 'matches' }, charge: season.matchesOf(team.id).length || null },
      { id: 't-roster', label: t('ab.roster'), icon: abilityIcon(ABILITY.roster), to: team.place, query: { tab: 'roster' }, charge: team.players.length || null },
      { id: 't-style', label: t('ab.style'), icon: abilityIcon(ABILITY.style), to: team.place, query: { tab: 'style' } },
    ];
  abilities.push(prep
    ? { id: 't-prep', label: t('ab.prep'), icon: abilityIcon(ABILITY.prep), to: prep, ultimate: true, ready: next?.status === 'live' || !next?.at, cooldown: next?.at && next.status !== 'live' ? { from: season.lastOf(team.id)?.end ?? next.at - 7 * DAY, to: next.at } : null }
    : { id: 't-prep', label: t('ab.prep'), icon: abilityIcon(ABILITY.prep), to: { kind: 'prep' }, ultimate: true });
  return {
    id: `${mine ? 'mine' : 'team'}:${team.id}`, kind: mine ? 'mine' : 'team', name: team.name, team, player: null, match: null,
    level: season.rankOf(team.id) < 900 ? season.rankOf(team.id) : null, xp: null,
    hp: x && x.games.length ? { a: x.wins, b: x.games.length, unit: 'games' } : null,
    mana: rec.w + rec.l + rec.d ? { a: rec.w, b: rec.w + rec.l + rec.d, unit: 'series' } : null,
    stats: [
      { k: t('stats.kda'), v: kda },
      { k: t('stats.length'), v: x && x.games.length ? clockText(Math.round(x.avg.duration)) : '–' },
      { k: t('stats.mmr'), v: team.totalMmr ? team.totalMmr.toLocaleString('pl-PL') : '–' },
    ],
    abilities: keyed(abilities),
  };
}

function playerUnit(season: Season, player: Player, team: Team, t: ReturnType<typeof useTranslations>): Unit {
  const x = statsPlayer(season, player.id);
  const perfs = x?.perfs ?? [];
  const n = perfs.length;
  const avg = (f: (p: (typeof perfs)[number]) => number) => (n ? perfs.reduce((s, p) => s + f(p), 0) / n : 0);
  const best = [...perfs].sort((a, b) => b.score - a.score)[0];
  const bestMatch = best ? season.match(best.game.matchId) : null;
  const top = x?.heroes[0]?.heroId ?? player.recentHeroes[0]?.[0] ?? 0;
  const score = scoreOf(season, player.id);
  return {
    id: `player:${player.id}`, kind: 'player', name: player.name, team, player, match: null, level: null, xp: null,
    hp: n ? { a: x!.wins, b: n, unit: 'games' } : null, mana: null,
    stats: [
      { k: t('stats.kda'), v: n ? `${avg((p) => p.kills).toFixed(1)}/${avg((p) => p.deaths).toFixed(1)}/${avg((p) => p.assists).toFixed(1)}` : '–' },
      { k: t('stats.gpm'), v: n ? String(Math.round(avg((p) => p.gpm))) : '–' },
      { k: t('stats.score'), v: score === null ? '–' : score.toFixed(1) },
    ],
    abilities: keyed([
      { id: 'p-games', label: t('ab.games'), icon: top ? <HeroIcon heroId={top} /> : abilityIcon(ABILITY.matches), to: player.place },
      { id: 'p-team', label: t('ab.team'), icon: <TeamCrestIcon team={team} />, to: team.place },
      { id: 'p-dossier', label: t('ab.dossier'), icon: abilityIcon(ABILITY.dossier), to: { kind: 'stats-page', id: 'dossier' } },
      bestMatch ? { id: 'p-best', label: t('ab.best'), icon: best && best.heroId ? <HeroIcon heroId={best.heroId} /> : abilityIcon(ABILITY.best), to: bestMatch.place, ultimate: true, ready: true } : { id: 'p-best', label: t('ab.best'), icon: abilityIcon(ABILITY.best), ultimate: true },
    ]),
  };
}

function matchUnit(season: Season, m: SeasonMatch, t: ReturnType<typeof useTranslations>, twitch: string | undefined): Unit {
  const a = season.team(m.a);
  const b = season.team(m.b);
  const unit = season.unitOf(m);
  const i = unit?.matches.findIndex((x) => x.id === m.id) ?? -1;
  const after = unit && i >= 0 ? unit.matches[i + 1] ?? unit.matches[0] : null;
  const list: Omit<Ability, 'key'>[] = [
    { id: 'm-a', label: a?.name ?? t('ab.teamA'), icon: <TeamCrestIcon team={a} />, to: a?.place },
    { id: 'm-b', label: b?.name ?? t('ab.teamB'), icon: <TeamCrestIcon team={b} />, to: b?.place },
    a && b ? { id: 'm-prep', label: t('ab.prep'), icon: abilityIcon(ABILITY.prep), to: { kind: 'prep', pair: [a.slug, b.slug] } } : { id: 'm-prep', label: t('ab.prep'), icon: abilityIcon(ABILITY.prep), to: { kind: 'prep' } },
    m.status !== 'done' && twitch
      ? { id: 'm-watch', label: t('ab.watch'), icon: abilityIcon(ABILITY.watch), href: twitch, ultimate: true, ready: m.status === 'live', cooldown: m.status === 'upcoming' && m.at ? { from: m.at - 7 * DAY, to: m.at } : null }
      : { id: 'm-next', label: t('ab.nextOfRound'), icon: abilityIcon(ABILITY.match), to: after && after.id !== m.id ? after.place : { kind: 'schedule' }, ultimate: true },
  ];
  return {
    id: `match:${m.id}`, kind: 'match', name: `${a?.name ?? '?'} – ${b?.name ?? '?'}`, team: null, player: null, match: m, level: null, xp: null,
    hp: m.status !== 'upcoming' ? { a: m.games.length, b: m.bestOf, unit: 'games' } : null, mana: null, stats: [], abilities: keyed(list),
  };
}

export function useUnit(): Unit {
  const season = useSeason();
  const persona = usePersona();
  const { place } = useNav();
  const t = useTranslations('v4');
  const { tournament } = useTournament();
  const now = useNow(60_000);
  return useMemo(() => {
    if (place.kind === 'team') { const team = season.team(place.id); if (team) return teamUnit(season, team, t, false); }
    if (place.kind === 'player') { const team = season.team(place.team); const p = season.player(place.team, place.id); if (team && p) return playerUnit(season, p, team, t); }
    if (place.kind === 'match') { const m = season.match(place.id); if (m) return matchUnit(season, m, t, tournament?.twitchUrl); }
    if (place.kind === 'account' && persona.team && ['matches', 'roster', 'availability'].includes(place.tab)) return teamUnit(season, persona.team, t, true);
    const played = season.matches.filter((m) => m.status === 'done').length;
    const all = season.world.matches.filter((m) => !m.bye).length;
    const span = season.span;
    const days = Math.max(1, Math.round((span.end - span.start) / DAY));
    const day = Math.min(days, Math.max(0, Math.round((season.now - span.start) / DAY)));
    return {
      id: 'tournament', kind: 'tournament', name: season.world.bundle.config.name, team: null, player: null, match: null,
      level: season.drawn && season.units.length ? season.unitIndex + 1 : null, xp: Math.min(1, Math.max(0, (season.now - span.start) / (span.end - span.start))),
      hp: season.drawn ? { a: played, b: all, unit: 'matches' } : { a: season.signedUp.length, b: season.world.teams.length, unit: 'teams' },
      mana: { a: day, b: days, unit: 'days' },
      stats: [
        { k: t('stats.teams'), v: String(season.teams.length) },
        { k: t('stats.players'), v: String(season.players.length) },
        { k: t('stats.games'), v: String(season.hasStats ? season.dataset.games.length : 0) },
      ],
      abilities: keyed(tournamentAbilities(season, t, persona, now)),
    };
  }, [season, persona, place, t, tournament?.twitchUrl, now]);
}

/** Whether an ability leads where we are now. */
export function useIsHere(): (a: Ability) => boolean {
  const nav = useNav();
  return (a) => !!a.to && samePlace(a.to, nav.place) && (!a.query || Object.entries(a.query).every(([k, v]) => nav.query(k) === v)) && (!!a.query || !nav.query('tab'));
}

