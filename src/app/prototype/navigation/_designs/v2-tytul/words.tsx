'use client';

// The words of Tytuł: the list on Start (each with its living fact), the children a word unfolds,
// and the path of words that makes a place's title. Pure data plus a few small fact components.

import { useTranslations } from 'next-intl';
import React from 'react';
import { useNotifications, usePersona, useSeason, useNow } from '../../_shared/context';
import { useAccountTabs } from '../../_shared/screens/AccountScreens';
import { LiveDot } from '../../_shared/pieces/basics';
import { Countdown, useLiveGame } from '../../_shared/pieces/matches';
import { recordOf } from '../../_shared/season/numbers';
import { pathOf, samePlace, STATS_OVERVIEW_IDS, type Place } from '../../_shared/places';
import { statsPages, titleOf } from '../../_shared/season/resolve';
import { tablesName } from '../../_shared/season/search';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { dayKey, DAY, words } from '../../_shared/season/time';
import type { Team } from '../../_shared/season/world';
import { t } from '../../_shared/text';

export interface Kid { key: string; label: string; place: Place; team?: Team | null; sub?: string; live?: boolean }
export interface Word {
  key: string;
  label: string;
  place: Place;
  fact?: React.ReactNode;
  /** The word the season asks for now: registration, the live or next match, the champion. */
  lead?: boolean;
  live?: boolean;
  kids?: Kid[];
  /** Kids drawn as crests. */
  crests?: boolean;
}

const short = (season: Season, id: string | null) => { const x = season.team(id); return x?.tag || x?.name || t('common.tbd'); };
export const pairText = (season: Season, m: SeasonMatch) => `${short(season, m.a)} – ${short(season, m.b)}`;

/** "Dziś 20:30", "Jutro 21:00", "Śr 21:00". */
export function whenWord(tt: (k: string, v?: Record<string, string>) => string, season: Season, at: number): string {
  const w = words(at, season.zone);
  const today = dayKey(season.now, season.zone);
  const day = dayKey(at, season.zone);
  if (day === today) return tt('today', { time: w.time });
  if (day === dayKey(season.now + DAY, season.zone)) return tt('tomorrow', { time: w.time });
  const wd = w.weekday.charAt(0).toUpperCase() + w.weekday.slice(1);
  return at - season.now < 6 * DAY ? tt('weekday', { day: wd, time: w.time }) : `${w.dateShort}, ${w.time}`;
}

function LiveFact({ m }: { m: SeasonMatch }) {
  const season = useSeason();
  const game = useLiveGame(m);
  const tt = useTranslations('v2');
  return (
    <span className="inline-flex items-baseline gap-3 min-w-0">
      <LiveDot className="self-center" />
      <span className="truncate">{short(season, m.a)} <b className="tabular-nums" style={{ color: 'var(--ink-heading)' }}>{m.scoreA ?? 0}:{m.scoreB ?? 0}</b> {short(season, m.b)}</span>
      {game && <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>{tt('game', { n: game.number })}</span>}
    </span>
  );
}

function ClosesFact() {
  const season = useSeason();
  const tt = useTranslations('v2');
  return <span className="tabular-nums">{tt('until', { date: words(season.registration.closes, season.zone).dateLong })} · <Countdown to={season.registration.closes} /></span>;
}

/** The word the season leads with, by state. */
function leadWord(season: Season, tt: ReturnType<typeof useTranslations>): Word | null {
  if (season.registrationOpen) return { key: 'lead', lead: true, label: tt('registration'), place: { kind: 'account', tab: 'register' }, fact: <ClosesFact /> };
  const live = season.liveMatch;
  if (live) return { key: 'lead', lead: true, live: true, label: tt('live'), place: live.place, fact: <LiveFact m={live} /> };
  if (season.champion) return { key: 'lead', lead: true, label: tt('champion'), place: season.champion.place, fact: season.champion.name };
  const next = season.nextMatch;
  if (next?.at) return { key: 'lead', lead: true, label: whenWord(tt, season, next.at), place: next.place, fact: pairText(season, next) };
  return null;
}

function scheduleKids(season: Season): Kid[] {
  return season.units.map((u) => ({ key: `p:${pathOf(u.place)}`, label: u.label, place: u.place, live: u.matches.some((m) => m.status === 'live'), sub: u.matches.length ? `${u.matches.filter((m) => m.status === 'done').length}/${u.matches.length}` : undefined }));
}

function tableKids(season: Season): Kid[] {
  if (season.has.lan) return [{ key: 'p:/swiss', label: t('places.swiss'), place: { kind: 'swiss' } }, { key: 'p:/tables', label: t('places.table'), place: { kind: 'tables' } }, { key: 'p:/lan', label: t('places.lan'), place: { kind: 'lan' } }];
  if (season.tables.length < 2) return [];
  return season.tables.map((x) => ({ key: `p:${pathOf(x.group.place)}`, label: x.group.name, place: x.group.place, team: x.rows[0]?.played ? x.rows[0].team : null, sub: x.rows[0]?.played ? x.rows[0].team.name : undefined }));
}

function statsKids(season: Season): Kid[] {
  const pages = statsPages(season);
  return [
    ...pages.filter((p) => p.main).map((p) => ({ key: `p:${pathOf(p.place)}`, label: p.title, place: p.place })),
    { key: 'p:/stats/advanced', label: t('places.statsAdvanced'), place: { kind: 'stats-advanced' } },
    ...pages.filter((p) => !p.main).map((p) => ({ key: `p:${pathOf(p.place)}`, label: p.title, place: p.place })),
    { key: 'p:/prep', label: t('places.prep'), place: { kind: 'prep' } },
  ];
}

/** The list of words, in order. */
export function useWords(): { words: Word[]; small: Word[] } {
  const season = useSeason();
  const persona = usePersona();
  const tabs = useAccountTabs();
  const notices = useNotifications();
  const tt = useTranslations('v2');
  useNow(60_000);
  const list: Word[] = [];
  const lead = leadWord(season, tt);
  if (lead) list.push(lead);

  const unit = season.units[season.unitIndex];
  list.push({
    key: 'schedule', label: t('places.schedule'), place: { kind: 'schedule' }, kids: scheduleKids(season),
    fact: !season.drawn ? tt('draw', { date: words(season.registration.draw, season.zone).dateLong }) : unit ? `${unit.label}, ${tt('played', { played: String(unit.matches.filter((m) => m.status === 'done').length), all: String(unit.matches.length) })}` : undefined,
  });
  const leader = season.leader;
  list.push({ key: 'tables', label: season.has.lan ? t('places.swiss') : tablesName(season), place: { kind: season.has.lan ? 'swiss' : 'tables' }, kids: tableKids(season), fact: leader ? tt('points', { team: leader.team.name, n: String(leader.points) }) : undefined });
  if (season.has.lan) {
    const lanUnit = season.unit('lan');
    list.push({ key: 'lan', label: t('places.lan'), place: { kind: 'lan' }, fact: lanUnit?.start ? words(lanUnit.start, season.zone).dateLong : undefined });
  }
  if (season.has.bracket) {
    const open = season.bracket.find((m) => m.status === 'live') ?? season.bracket.find((m) => m.status === 'upcoming' && m.a && m.b);
    list.push({ key: 'bracket', label: t('places.bracket'), place: { kind: 'bracket' }, fact: season.champion ? season.champion.name : open ? pairText(season, open) : undefined });
  }
  list.push({ key: 'teams', label: t('places.teams'), place: { kind: 'teams' }, crests: true, fact: season.drawn ? tt('teams', { n: season.teams.length }) : tt('signed', { n: season.teams.length }), kids: season.teams.map((x) => ({ key: `p:${pathOf(x.place)}`, label: x.name, place: x.place, team: x })) });
  const kills = season.hasStats ? recordOf(season, 'kills') : null;
  list.push({ key: 'stats', label: t('places.stats'), place: { kind: 'stats' }, kids: statsKids(season), fact: kills ? tt('record', { value: kills.text, player: kills.name }) : undefined });
  if (season.has.pickem) list.push({ key: 'pickem', label: t('places.pickem'), place: { kind: 'pickem' } });
  if (season.has.fantasy) list.push({ key: 'fantasy', label: t('places.fantasy'), place: { kind: 'fantasy' } });
  list.push({ key: 'cards', label: tt('cards'), place: { kind: 'cards' } });

  if (persona.team) {
    const next = season.nextOf(persona.team.id);
    const opp = next ? season.opponent(next, persona.team.id) : null;
    const mineTabs = tabs.filter((x) => x !== 'profile' && x !== 'register');
    list.push({
      key: 'mine', label: tt('mine'), place: { kind: 'account', tab: mineTabs[0] ?? 'roster' },
      fact: next && opp ? (next.status === 'live' ? <LiveFact m={next} /> : `${opp.name}${next.at ? `, ${whenWord(tt, season, next.at).toLowerCase()}` : ''}`) : persona.team.name,
      kids: [...mineTabs.map((tab) => ({ key: `p:/account/${tab}`, label: t(`account.tabs.${tab}`), place: { kind: 'account', tab } as Place })), { key: `p:${pathOf(persona.team.place)}`, label: persona.team.name, place: persona.team.place, team: persona.team }],
    });
  }
  const unread = notices.filter((n) => n.unread).length;
  if (persona.key === 'guest') list.push({ key: 'account', label: t('places.signin'), place: { kind: 'signin' } });
  else {
    list.push({
      key: 'account', label: persona.name ?? t('places.account'), place: { kind: 'account', tab: 'profile' },
      fact: unread ? <span style={{ color: 'var(--ink-heading)' }}>{tt('unread', { n: unread })}</span> : t(`account.role.${persona.isOrganizer ? 'organizer' : persona.isCaster ? 'caster' : persona.isCaptain ? 'captain' : persona.player ? 'player' : 'viewer'}`),
      kids: [
        { key: 'p:/account', label: t('account.tabs.profile'), place: { kind: 'account', tab: 'profile' } },
        { key: 'p:/notifications', label: t('places.notifications'), place: { kind: 'notifications' }, sub: unread ? String(unread) : undefined },
        ...(tabs.includes('register') ? [{ key: 'p:/account/register', label: t('account.tabs.register'), place: { kind: 'account', tab: 'register' } as Place }] : []),
        ...(persona.isOrganizer ? [{ key: 'p:/admin', label: t('places.admin'), place: { kind: 'admin' } as Place }] : []),
        ...(persona.isCaster ? [{ key: 'p:/caster', label: t('places.caster'), place: { kind: 'caster' } as Place }] : []),
      ],
    });
  }

  const small: Word[] = [
    ...(persona.isOrganizer ? [{ key: 'admin', label: t('places.admin'), place: { kind: 'admin' } as Place }] : []),
    ...(persona.isCaster ? [{ key: 'caster', label: t('places.caster'), place: { kind: 'caster' } as Place }] : []),
    { key: 'rules', label: t('places.rules'), place: { kind: 'rules' } },
    ...(season.has.prizes ? [{ key: 'prizes', label: t('places.prizes'), place: { kind: 'prizes' } as Place }] : []),
    { key: 'privacy', label: t('places.privacy'), place: { kind: 'privacy' } },
    ...(season.has.otherEditions ? [{ key: 'editions', label: t('places.editions'), place: { kind: 'editions' } as Place }] : []),
  ];
  return { words: list, small };
}

/** Which word a place belongs to. */
export function rootOf(season: Season, place: Place, list: Word[], small: Word[]): Word | null {
  const lead = list.find((w) => w.lead);
  if (lead && samePlace(lead.place, place)) return lead;
  const by = (key: string) => list.find((w) => w.key === key) ?? small.find((w) => w.key === key) ?? null;
  switch (place.kind) {
    case 'start': return null;
    case 'tables': case 'group': case 'swiss': return by('tables');
    case 'lan': return by('lan');
    case 'bracket': return by('bracket');
    case 'schedule': case 'match': return by('schedule');
    case 'teams': case 'team': case 'player': return by('teams');
    case 'stats': case 'stats-advanced': case 'stats-page': case 'prep': return by('stats');
    case 'cards': case 'card-game': return by('cards');
    case 'account': return ['matches', 'roster', 'availability'].includes(place.tab) && by('mine') ? by('mine') : by('account');
    case 'signin': case 'notifications': return by('account');
    case 'admin': return by('admin') ?? by('account');
    case 'caster': return by('caster') ?? by('account');
    default: return by(place.kind);
  }
}

export interface Crumb { key: string; label: string; place: Place; /** What it unfolds: the kids of `of` at this level. */ level: number }

/** The words after the root: one or two more. */
export function crumbsOf(season: Season, place: Place, root: Word | null): Crumb[] {
  const c = (p: Place, label: string, level: number): Crumb => ({ key: `p:${pathOf(p)}`, label, place: p, level });
  if (root && samePlace(root.place, place)) return [];
  switch (place.kind) {
    case 'group': case 'tables': case 'schedule': case 'stats-advanced': case 'notifications': case 'admin':
      return [c(place, titleOf(season, place), 1)];
    case 'swiss': return season.has.lan ? [c(place, t('places.swiss'), 1)] : [];
    case 'match': {
      const m = season.match(place.id);
      if (!m) return [];
      const u = season.unitOf(m);
      return [...(u ? [c(u.place, u.label, 1)] : []), c(m.place, pairText(season, m), 2)];
    }
    case 'team': return [c(place, titleOf(season, place), 1)];
    case 'player': { const team = season.team(place.team); return team ? [c(team.place, team.name, 1), c(place, titleOf(season, place), 2)] : []; }
    case 'stats-page': {
      const adv = !STATS_OVERVIEW_IDS.includes(place.id);
      return [...(adv ? [c({ kind: 'stats-advanced' }, t('places.statsAdvanced'), 1)] : []), c(place, titleOf(season, place), adv ? 2 : 1)];
    }
    case 'prep': {
      const pair = place.pair?.map((x) => season.team(x));
      return [c({ kind: 'prep' }, t('places.prep'), 1), ...(pair?.[0] && pair[1] ? [c(place, `${pair[0].tag || pair[0].name} – ${pair[1].tag || pair[1].name}`, 2)] : [])];
    }
    case 'card-game': return [c(place, titleOf(season, place), 1)];
    case 'rules': return place.section ? [c(place, titleOf(season, place), 1)] : [];
    case 'account': return [c(place, t(`account.tabs.${place.tab}`), 1)];
    case 'unknown': return [c(place, t('places.notFound'), 1)];
    default: return [];
  }
}

/** The neighbours a path word unfolds (level 1: the root's kids; level 2: e.g. the players of the team). */
export function kidsAt(season: Season, root: Word | null, crumbs: Crumb[], level: number): Kid[] {
  if (level <= 1) return root?.kids ?? [];
  const parent = crumbs[level - 2];
  const here = crumbs[level - 1];
  if (!here) return [];
  switch (here.place.kind) {
    case 'player': { const team = season.team((here.place as { team: string }).team); return team?.players.map((p) => ({ key: `p:${pathOf(p.place)}`, label: p.name, place: p.place, sub: p.role ?? undefined })) ?? []; }
    case 'match': {
      const u = parent ? season.unit((parent.place as { unit?: string }).unit ?? '') : null;
      return u?.matches.map((m) => ({ key: `p:${pathOf(m.place)}`, label: pairText(season, m), place: m.place, live: m.status === 'live', sub: m.scoreA !== null ? `${m.scoreA}:${m.scoreB}` : m.at ? words(m.at, season.zone).time : undefined })) ?? [];
    }
    case 'stats-page': return statsPages(season).filter((p) => !p.main).map((p) => ({ key: `p:${pathOf(p.place)}`, label: p.title, place: p.place }));
    default: return [];
  }
}
