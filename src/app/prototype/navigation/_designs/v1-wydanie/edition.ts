'use client';

// Today's edition: what is going on, ranked by how much it matters now. The lead is set by the
// state of the season; every other story gets a weight (how fresh, how surprising, how big), and the
// weight decides its size on the sheet. Nothing here draws.

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { heroName } from '@/lib/stats-lab/heroes';
import { usePersona, useSeason } from '../../_shared/context';
import type { Persona } from '../../_shared/fixtures/persona';
import type { Place } from '../../_shared/places';
import { newestRecord, recordOf, topPlayers, type SeasonRecord } from '../../_shared/season/numbers';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { DAY, HOUR, words } from '../../_shared/season/time';
import type { Team } from '../../_shared/season/world';
import { roundName } from '../../_shared/screens/BracketScreens';
import { matchContext } from '../../_shared/screens/MatchScreen';
import { t as shared } from '../../_shared/text';

export type StoryKind = 'next' | 'result' | 'record' | 'mover' | 'streak' | 'leader' | 'mvp' | 'hero' | 'newTeam' | 'first' | 'tonight';

export interface Story {
  id: string;
  kind: StoryKind;
  weight: number;
  place: Place;
  kicker: string;
  headline: string;
  deck?: string;
  match?: SeasonMatch;
  teams: Team[];
  heroId?: number;
  /** A number set as large as the headline. */
  figure?: string;
  person?: { name: string; avatar: string | null };
  upset?: boolean;
}

export type Lead =
  | { kind: 'match'; match: SeasonMatch; live: boolean; bracket: boolean }
  | { kind: 'registration' }
  | { kind: 'champion'; team: Team; final: SeasonMatch | null };

export interface Edition {
  lead: Lead;
  stories: Story[];
  /** Matches already told by a story, so the lists below leave them out. */
  told: Set<string>;
}

type T = ReturnType<typeof useTranslations>;

const ids = (season: Season, ...list: (string | null | undefined)[]) => list.flatMap((x) => { const team = season.team(x); return team ? [team] : []; });

function leadOf(season: Season): Lead {
  if (!season.drawn) return { kind: 'registration' };
  if (season.champion) {
    const final = [...season.bracket].sort((a, b) => b.end - a.end).find((m) => !m.nextWinner && m.side !== 'third_place' && m.status === 'done') ?? null;
    return { kind: 'champion', team: season.champion, final };
  }
  const m = season.liveMatch ?? season.nextMatch;
  if (m) return { kind: 'match', match: m, live: m.status === 'live', bracket: m.stageKind === 'bracket' };
  return { kind: 'registration' };
}

function resultStory(season: Season, m: SeasonMatch, t: T): Story {
  const bWon = m.winnerId === m.b;
  const [w, l] = bWon ? [m.b, m.a] : [m.a, m.b];
  const score = bWon ? `${m.scoreB}:${m.scoreA}` : `${m.scoreA}:${m.scoreB}`;
  const hours = (season.now - m.end) / HOUR;
  const rankW = w ? season.rankOf(w) : 999;
  const rankL = l ? season.rankOf(l) : 999;
  const upset = !!m.winnerId && rankL < 900 && rankW - rankL >= 3;
  const close = Math.min(m.scoreA ?? 0, m.scoreB ?? 0) > 0;
  const weight = 40 + Math.max(0, 30 - hours / 2) + (upset ? 15 : 0) + (m.stageKind === 'bracket' ? 15 : 0) + (close ? 4 : 0);
  const winner = season.team(w)?.name ?? '?';
  const loser = season.team(l)?.name ?? '?';
  const day = words(m.end, season.zone);
  return {
    id: `r:${m.id}`, kind: 'result', weight, place: m.place, kicker: t(upset ? 'kicker.upset' : m.stageKind === 'bracket' ? 'kicker.bracket' : 'kicker.result'),
    headline: `${winner} ${score} ${loser}`, deck: [matchContext(season, m), `${day.weekdayLong} ${day.date}`].filter(Boolean).join(', '), match: m, teams: ids(season, w, l), upset,
  };
}

function recordStory(season: Season, r: SeasonRecord, t: T, newest: boolean): Story {
  const days = (season.now - r.at) / DAY;
  const date = words(r.at, season.zone).dateLong;
  return {
    id: `rec:${r.key}`, kind: 'record', weight: newest ? Math.max(32, 76 - days * 8) : 44, place: r.place, kicker: r.key === 'kills' ? t('kicker.kills') : `${t('kicker.record')}: ${r.label.toLowerCase()}`,
    headline: r.heroId > 0 ? t('head.record', { player: r.name, hero: heroName(r.heroId) }) : t('head.recordNoHero', { player: r.name }),
    deck: r.team && r.opponent ? t('deck.recordOf', { team: r.team.name, opponent: r.opponent.name, date }) : t('deck.recordShort', { date }),
    figure: r.text, heroId: r.heroId, teams: r.team ? [r.team] : [], person: { name: r.name, avatar: r.avatar },
  };
}

function seasonStories(season: Season, lead: Lead, t: T): Story[] {
  const out: Story[] = [];
  const leadId = lead.kind === 'match' ? lead.match.id : lead.kind === 'champion' ? lead.final?.id : null;
  // Tonight's other matches: as near as the lead.
  for (const m of season.upcoming.concat(season.live)) {
    if (m.id === leadId || m.at === null || !m.a || !m.b) continue;
    const hours = (m.at - season.now) / HOUR;
    if (m.status !== 'live' && (hours < 0 || hours > 30)) continue;
    const w = words(m.at, season.zone);
    out.push({
      id: `n:${m.id}`, kind: m.status === 'live' ? 'tonight' : 'next', weight: m.status === 'live' ? 80 : 62 - hours, place: m.place, kicker: t(m.status === 'live' ? 'kicker.live' : 'kicker.tonight'),
      headline: t('head.next', { a: season.team(m.a)?.name ?? '?', b: season.team(m.b)?.name ?? '?' }), deck: [matchContext(season, m), w.time].filter(Boolean).join(', '), match: m, teams: ids(season, m.a, m.b),
    });
  }
  for (const m of season.lastResults(8)) if (m.id !== leadId && m.a && m.b) out.push(resultStory(season, m, t));
  const fresh = newestRecord(season);
  if (fresh) out.push(recordStory(season, fresh, t, true));
  const kills = recordOf(season, 'kills');
  if (kills && fresh?.key !== 'kills') out.push(recordStory(season, kills, t, false));
  if (season.phase === 'stage') {
    const lead = season.leader;
    if (lead) out.push({ id: 'leader', kind: 'leader', weight: 38, place: season.tableOf(lead.team.id)?.group.place ?? { kind: 'tables' }, kicker: t('kicker.leader'), headline: t('head.leader', { team: lead.team.name }), deck: t('deck.leader', { points: lead.points, n: lead.played }), teams: [lead.team] });
    const mover = season.movers.find((r) => r.move > 1);
    if (mover) {
      const group = season.has.groups ? season.tableOf(mover.team.id)?.group.name ?? 'none' : 'none';
      out.push({ id: `mv:${mover.team.id}`, kind: 'mover', weight: 35 + mover.move * 3, place: season.tableOf(mover.team.id)?.group.place ?? { kind: 'tables' }, kicker: t('kicker.mover'), headline: t('head.mover', { team: mover.team.name, n: mover.move }), deck: t('deck.mover', { place: mover.place, group }), teams: [mover.team], figure: `▲${mover.move}` });
    }
  }
  const streak = season.teams.flatMap((team) => { const s = season.streakOf(team.id); return s?.result === 'W' && s.length >= 3 ? [{ team, n: s.length }] : []; }).sort((a, b) => b.n - a.n)[0];
  if (streak) {
    const last = season.lastOf(streak.team.id);
    const opp = last && season.opponent(last, streak.team.id);
    const score = last ? (last.a === streak.team.id ? `${last.scoreA}:${last.scoreB}` : `${last.scoreB}:${last.scoreA}`) : '';
    out.push({ id: `st:${streak.team.id}`, kind: 'streak', weight: 33 + streak.n * 4, place: streak.team.place, kicker: t('kicker.streak'), headline: t('head.streak', { team: streak.team.name, n: streak.n }), deck: opp ? t('deck.streak', { score, team: opp.name }) : undefined, teams: [streak.team], figure: String(streak.n) });
  }
  const best = topPlayers(season, null, 1)[0];
  if (best && best.games > 2) out.push({ id: 'mvp', kind: 'mvp', weight: season.phase === 'over' ? 70 : 36, place: best.place, kicker: t('kicker.mvp'), headline: t('head.mvp', { player: best.name }), deck: t('deck.mvp', { value: best.value.toFixed(1), team: best.team?.name ?? '' }), teams: best.team ? [best.team] : [], person: { name: best.name, avatar: best.avatar }, figure: best.value.toFixed(1) });
  if (season.hasStats) {
    const hero = [...season.model.heroes].filter((h) => h.picks > 0).sort((a, b) => b.picks - a.picks)[0];
    if (hero && hero.picks >= 4) out.push({ id: `h:${hero.heroId}`, kind: 'hero', weight: 30, place: { kind: 'stats-page', id: 'bohaterowie' }, kicker: t('kicker.hero'), headline: t('head.hero', { hero: heroName(hero.heroId) }), deck: t('deck.hero', { picks: hero.picks, wins: Math.round(hero.wr * 100) }), heroId: hero.heroId, teams: [] });
  }
  return out;
}

function registrationStories(season: Season, t: T): Story[] {
  const out: Story[] = [...season.signedUp].reverse().slice(0, 4).map((x, i): Story => ({
    id: `new:${x.id}`, kind: 'newTeam', weight: 52 - i * 6, place: x.place, kicker: t('kicker.newTeam'), headline: t('head.newTeam', { team: x.name }), deck: x.motto ? `„${x.motto}”` : undefined, teams: [x],
  }));
  const first = season.world.matches.find((m) => m.at !== null && !m.bye);
  if (first?.at) { const w = words(first.at, season.zone); out.push({ id: 'first', kind: 'first', weight: 40, place: { kind: 'schedule' }, kicker: t('kicker.first'), headline: t('head.first', { day: w.weekdayLong, time: w.time }), deck: w.dateLong, teams: [] }); }
  return out;
}

export function useEdition(): Edition {
  const season = useSeason();
  const t = useTranslations('v1');
  return useMemo(() => {
    const lead = leadOf(season);
    const stories = (lead.kind === 'registration' ? registrationStories(season, t) : seasonStories(season, lead, t)).sort((a, b) => b.weight - a.weight);
    // The rail tells the first four; results and matches further down are left to the lists below.
    const told = new Set<string>(stories.slice(0, 4).flatMap((s) => (s.match ? [s.match.id] : [])));
    if (lead.kind === 'match') told.add(lead.match.id);
    if (lead.kind === 'champion' && lead.final) told.add(lead.final.id);
    return { lead, stories, told };
  }, [season, t]);
}

export interface MineLine { kicker: string; title: string; line: string; place: Place; team: Team | null; links: { place: Place; label: string }[] }

/** The visitor's own column: their team's next step, or the caster's or organizer's door. */
export function useMine(): MineLine | null {
  const season = useSeason();
  const persona: Persona = usePersona();
  const t = useTranslations('v1');
  return useMemo(() => {
    const when = (m: SeasonMatch) => { const w = words(m.at ?? m.start, season.zone); return { day: w.weekdayLong, date: w.date, time: w.time }; };
    if (persona.team) {
      const team = persona.team;
      const next = season.nextOf(team.id);
      const opp = next && season.opponent(next, team.id);
      const line = !season.drawn ? '' : next && opp ? (next.status === 'live' ? t('deck.mineLive', { team: opp.name }) : t('deck.mine', { team: opp.name, ...when(next) })) : t('deck.noNext');
      const tabs = (persona.isCaptain ? ['matches', 'roster', 'availability'] : ['matches', 'roster']) as ('matches' | 'roster' | 'availability')[];
      return { kicker: t('kicker.mine'), title: team.name, line, place: { kind: 'account', tab: 'matches' }, team, links: tabs.map((tab) => ({ place: { kind: 'account', tab }, label: t(`mine.${tab}`) })) };
    }
    if (persona.isCaster) {
      const m = season.nextMatch;
      return { kicker: t('kicker.caster'), title: shared('places.caster'), line: m?.a && m.b ? t('deck.caster', { a: season.team(m.a)?.name ?? '', b: season.team(m.b)?.name ?? '', ...when(m) }) : '', place: { kind: 'caster' }, team: null, links: [] };
    }
    if (persona.isOrganizer) {
      return { kicker: t('kicker.organizer'), title: shared('places.admin'), line: season.upcoming.length ? t('deck.organizer', { n: season.upcoming.length }) : '', place: { kind: 'admin' }, team: null, links: [] };
    }
    if (persona.key !== 'guest' && season.registrationOpen) {
      return { kicker: t('kicker.registration'), title: t('mine.register'), line: '', place: { kind: 'account', tab: 'register' }, team: null, links: [] };
    }
    return null;
  }, [season, persona, t]);
}

export const bracketRound = (season: Season, m: SeasonMatch): string => roundName(m, season);
