// One-line stories from the data: headlines (for a front page, a ticker, a status line) and the
// notifications of a person. Each has the place it leads to.

import { heroName } from '@/lib/stats-lab/heroes';
import type { Place } from '../places';
import { t } from '../text';
import type { Persona } from '../fixtures/persona';
import { newestRecord, recordOf, topPlayers } from './numbers';
import { DAY, HOUR, words } from './time';
import type { Season, SeasonMatch } from './season';

export interface Story {
  id: string;
  kind: 'registration' | 'live' | 'next' | 'result' | 'record' | 'leader' | 'streak' | 'mover' | 'champion' | 'mvp';
  text: string;
  place: Place;
  /** The teams it is about (ids), for crests. */
  teams: string[];
  at: number;
}

const name = (season: Season, id: string | null) => season.team(id)?.name ?? t('common.tbd');
const when = (season: Season, at: number) => { const w = words(at, season.zone); return { day: w.weekdayLong, date: w.date, time: w.time }; };
/** Letnia has a few games without heroes. */
const heroOf = (id: number) => (id > 0 ? heroName(id) : 'none');
const ids = (...list: (string | null | undefined)[]) => list.filter((x): x is string => !!x);

function resultStory(season: Season, m: SeasonMatch): Story {
  const bWon = m.winnerId === m.b;
  const [w, l] = bWon ? [m.b, m.a] : [m.a, m.b];
  const score = bWon ? `${m.scoreB}:${m.scoreA}` : `${m.scoreA}:${m.scoreB}`;
  const text = t(!m.winnerId ? 'stories.draw' : m.forfeit ? 'stories.walkover' : 'stories.result', { winner: name(season, w), loser: name(season, l), score });
  return { id: `result:${m.id}`, kind: 'result', text, place: m.place, teams: ids(w, l), at: m.end };
}

function beforeTheSeason(season: Season): Story[] {
  const { registration, now } = season;
  const first = season.world.matches.find((m) => m.at !== null);
  return [
    ...(season.registrationOpen ? [{ id: 'reg', kind: 'registration' as const, text: t('stories.registration', when(season, registration.closes)), place: { kind: 'account', tab: 'register' } as Place, teams: [], at: registration.closes }] : []),
    { id: 'signed', kind: 'registration', text: t('stories.signedUp', { n: season.teams.length }), place: { kind: 'teams' }, teams: season.teams.slice(0, 3).map((x) => x.id), at: now },
    ...[...season.teams].reverse().slice(0, 3).map((x): Story => ({ id: `new:${x.id}`, kind: 'registration', text: t('stories.newTeam', { team: x.name }), place: x.place, teams: [x.id], at: now })),
    ...(first ? [{ id: 'first', kind: 'next' as const, text: t('stories.firstMatch', when(season, first.at!)), place: { kind: 'schedule' } as Place, teams: [], at: first.at! }] : []),
  ];
}

function championStory(season: Season): Story[] {
  const c = season.champion;
  return c ? [{ id: 'champion', kind: 'champion', text: t('stories.champion', { team: c.name }), place: c.place, teams: [c.id], at: season.now }] : [];
}
function liveStory(season: Season): Story[] {
  const m = season.liveMatch;
  return m ? [{ id: `live:${m.id}`, kind: 'live', text: t('stories.live', { a: name(season, m.a), b: name(season, m.b), score: `${m.scoreA}:${m.scoreB}` }), place: m.place, teams: ids(m.a, m.b), at: season.now }] : [];
}
function nextStory(season: Season): Story[] {
  const m = season.nextMatch;
  return m?.at ? [{ id: `next:${m.id}`, kind: 'next', text: t('stories.next', { a: name(season, m.a), b: name(season, m.b), ...when(season, m.at) }), place: m.place, teams: ids(m.a, m.b), at: m.at }] : [];
}
function recordStories(season: Season): Story[] {
  const fresh = newestRecord(season);
  const kills = recordOf(season, 'kills');
  const out: Story[] = [];
  if (fresh) out.push({ id: `record:${fresh.key}`, kind: 'record', text: t('stories.record', { label: fresh.label.toLowerCase(), value: fresh.text, player: fresh.name, hero: heroOf(fresh.heroId) }), place: fresh.place, teams: ids(fresh.team?.id), at: fresh.at });
  if (kills && fresh?.key !== 'kills') out.push({ id: 'record:kills', kind: 'record', text: t('stories.kills', { value: kills.text, player: kills.name, hero: heroOf(kills.heroId) }), place: kills.place, teams: ids(kills.team?.id), at: kills.at });
  return out;
}
function mvpStory(season: Season): Story[] {
  const best = topPlayers(season, null, 1)[0];
  return best && best.games > 2 ? [{ id: 'mvp', kind: 'mvp', text: t('stories.mvp', { player: best.name, value: best.value.toFixed(1) }), place: best.place, teams: ids(best.team?.id), at: season.now }] : [];
}
function tableStories(season: Season): Story[] {
  if (season.phase !== 'stage') return mvpStory(season);
  const out: Story[] = mvpStory(season);
  const row = season.leader;
  if (row) {
    const { group } = season.tables[0];
    const text = season.has.groups ? t('stories.leaderOf', { team: row.team.name, points: row.points, group: group.name }) : t('stories.leader', { team: row.team.name, points: row.points });
    out.push({ id: 'leader', kind: 'leader', text, place: group.place, teams: [row.team.id], at: season.now });
  }
  const streak = season.teams.flatMap((team) => { const s = season.streakOf(team.id); return s?.result === 'W' && s.length >= 2 ? [{ team, n: s.length }] : []; }).sort((a, b) => b.n - a.n)[0];
  if (streak) out.push({ id: `streak:${streak.team.id}`, kind: 'streak', text: t('stories.streak', { team: streak.team.name, n: streak.n }), place: streak.team.place, teams: [streak.team.id], at: season.now });
  const mover = season.movers.find((r) => r.move > 1);
  if (mover) out.push({ id: `mover:${mover.team.id}`, kind: 'mover', text: t('stories.mover', { team: mover.team.name, n: mover.move, place: mover.place }), place: season.tableOf(mover.team.id)?.group.place ?? { kind: 'tables' }, teams: [mover.team.id], at: season.now });
  return out;
}

/** Five to twelve headlines, the most urgent first. */
export function headlines(season: Season): Story[] {
  if (!season.drawn) return beforeTheSeason(season);
  return [
    ...championStory(season), ...liveStory(season), ...nextStory(season), ...season.lastResults(3).map((m) => resultStory(season, m)), ...recordStories(season), ...tableStories(season),
  ].slice(0, 12);
}

export interface Notice { id: string; text: string; at: number; place: Place; unread: boolean; teams: string[] }
type Draft = Omit<Notice, 'unread'>;

function registrationNotices(season: Season, persona: Persona): Draft[] {
  const { team } = persona;
  if (team) return [{ id: 'team-in', text: t('notices.teamIn', { team: team.name }), at: season.registration.opens + 2 * DAY, place: { kind: 'account', tab: 'roster' }, teams: [team.id] }];
  if (persona.isOrganizer) {
    return season.teams.slice(-3).map((x, i) => ({ id: `org:${x.id}`, text: t('notices.newTeam', { team: x.name }), at: season.now - (i + 1) * 7 * HOUR, place: x.place, teams: [x.id] }));
  }
  return season.registrationOpen ? [{ id: 'reg', text: t('notices.registration', when(season, season.registration.closes)), at: season.now - 5 * HOUR, place: { kind: 'account', tab: 'register' }, teams: [] }] : [];
}

function teamNotices(season: Season, teamId: string): Draft[] {
  const out: Draft[] = [];
  const next = season.nextOf(teamId);
  const opp = next && season.opponent(next, teamId);
  if (next?.at && opp) {
    const live = next.status === 'live';
    out.push({ id: `n:${next.id}`, text: t(live ? 'notices.live' : 'notices.next', { team: opp.name, ...when(season, next.at) }), at: live ? next.start : Math.min(season.now - HOUR, next.at - DAY), place: next.place, teams: [opp.id] });
  }
  for (const m of season.matchesOf(teamId).filter((x) => x.status === 'done').slice(-3)) {
    const o = season.opponent(m, teamId);
    if (o) out.push({ id: `r:${m.id}`, text: t('notices.result', { me: name(season, teamId), team: o.name, score: m.a === teamId ? `${m.scoreA}:${m.scoreB}` : `${m.scoreB}:${m.scoreA}` }), at: m.end, place: m.place, teams: [o.id] });
  }
  return out;
}

function staffNotices(season: Season, persona: Persona): Draft[] {
  const out: Draft[] = season.lastResults(3).map((m) => { const s = resultStory(season, m); return { id: s.id, text: s.text, at: s.at, place: s.place, teams: s.teams }; });
  const next = season.nextMatch;
  if (next?.at && persona.isCaster) out.push({ id: `c:${next.id}`, text: t('notices.cast', { a: name(season, next.a), b: name(season, next.b), ...when(season, next.at) }), at: Math.min(season.now - 2 * HOUR, next.at - DAY), place: { kind: 'caster' }, teams: ids(next.a, next.b) });
  if (next?.at && persona.isOrganizer) out.push({ id: 'org', text: t('notices.organizer', { n: season.today.length || season.upcoming.length }), at: season.now - 3 * HOUR, place: { kind: 'admin' }, teams: [] });
  return out;
}

/** A signed-in person's notifications, newest first; nothing for a guest. */
export function notifications(season: Season, persona: Persona): Notice[] {
  if (persona.key === 'guest') return [];
  const list = !season.drawn ? registrationNotices(season, persona) : persona.team ? teamNotices(season, persona.team.id) : staffNotices(season, persona);
  return list.map((n) => ({ ...n, unread: season.now - n.at < 26 * HOUR })).sort((a, b) => b.at - a.at);
}
