'use client';

// The foot of every page: three more stories, chosen by what the page is about (a match leads to
// both teams and the next match of its round; a team to its next match, its best player and its
// table), then filled from today's edition.

import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { pathOf, type Place } from '../../_shared/places';
import { TeamCrest } from '../../_shared/pieces/basics';
import { scoreOf } from '../../_shared/pieces/team';
import { neighbours, titleOf } from '../../_shared/season/resolve';
import type { Season } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import type { Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { useEdition } from './edition';
import { Headline, Kicker } from './Front';

interface Door { place: Place; kicker: string; headline: string; deck?: string; team?: Team | null }

function teamDoor(season: Season, team: Team | null, kicker: string): Door[] {
  if (!team) return [];
  const r = season.recordOfTeam(team.id);
  const rank = season.rankOf(team.id);
  return [{ place: team.place, kicker, headline: team.name, deck: [rank < 900 ? `${rank}.` : null, r.w + r.l + r.d ? `${r.w}–${r.l}` : null].filter(Boolean).join('  '), team }];
}

function specific(season: Season, place: Place): Door[] {
  const next = (kicker: string, m = season.nextMatch): Door[] => {
    if (!m) return [];
    const w = words(m.at ?? m.start, season.zone);
    return [{ place: m.place, kicker, headline: `${season.team(m.a)?.name ?? shared('common.tbd')} – ${season.team(m.b)?.name ?? shared('common.tbd')}`, deck: `${w.weekdayLong} ${w.date}, ${w.time}` }];
  };
  const { next: after } = neighbours(season, place);
  const nextSibling: Door[] = after ? [{ place: after, kicker: shared('common.next'), headline: titleOf(season, after) }] : [];
  switch (place.kind) {
    case 'match': {
      const m = season.match(place.id);
      if (!m) return [];
      return [...teamDoor(season, season.team(m.a), shared('places.teams')), ...teamDoor(season, season.team(m.b), shared('places.teams')), ...nextSibling];
    }
    case 'team': {
      const team = season.team(place.id);
      if (!team) return [];
      const best = [...team.players].sort((a, b) => (scoreOf(season, b.id) ?? -1) - (scoreOf(season, a.id) ?? -1))[0];
      const table = season.tableOf(team.id);
      return [
        ...next(shared('team.next'), season.nextOf(team.id) ?? undefined),
        ...(best ? [{ place: best.place, kicker: shared('team.roster'), headline: best.name, deck: best.role ?? undefined }] : []),
        ...(table ? [{ place: table.group.place, kicker: titleOf(season, { kind: 'tables' }), headline: table.group.name }] : []),
      ];
    }
    case 'player': {
      const team = season.team(place.team);
      return [...teamDoor(season, team, shared('places.teams')), ...nextSibling, ...next(shared('team.next'), team ? season.nextOf(team.id) ?? undefined : undefined)];
    }
    case 'group': {
      const table = season.table(place.id);
      const lead = table?.rows[0];
      return [...(lead ? teamDoor(season, lead.team, shared('places.teams')) : []), ...nextSibling, ...next(shared('schedule.next'))];
    }
    case 'stats-page': case 'stats': case 'stats-advanced': {
      const { prev } = neighbours(season, place);
      return [...nextSibling, ...(prev ? [{ place: prev, kicker: shared('common.prev'), headline: titleOf(season, prev) }] : []), { place: { kind: 'stats-page', id: 'rekordy' }, kicker: shared('places.stats'), headline: titleOf(season, { kind: 'stats-page', id: 'rekordy' }) }];
    }
    default: return [...nextSibling, ...next(shared('schedule.next'))];
  }
}

export function Related({ place }: { place: Place }) {
  const t = useTranslations('v1');
  const season = useSeason();
  const { stories } = useEdition();
  const doors = useMemo(() => {
    const here = pathOf(place);
    const seen = new Set<string>([here]);
    const out: Door[] = [];
    for (const d of [...specific(season, place), ...stories.map((s): Door => ({ place: s.place, kicker: s.kicker, headline: s.headline, deck: s.deck }))]) {
      const k = pathOf(d.place);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(d);
      if (out.length === 3) break;
    }
    return out;
  }, [season, place, stories]);
  if (!doors.length || place.kind === 'start') return null;
  return (
    <nav aria-label={t('sections.more')} className="v1-related v1-gutter mt-6 pb-24 sm:pb-16">
      <div aria-hidden className="h-[5px] mb-4" style={{ borderTop: '3px solid var(--ink-title)', borderBottom: '1px solid var(--ink-title)' }} />
      <ul className="grid gap-y-5 sm:grid-cols-3">
        {doors.map((d, i) => (
          <li key={pathOf(d.place)} className={i > 0 ? 'sm:pl-6 sm:border-l' : 'sm:pr-6'} style={{ borderColor: 'var(--line)' }}>
            <PlaceLink to={d.place} data-story className="group v1-focus flex items-start gap-3">
              {d.team && <TeamCrest team={d.team} size={40} />}
              <span className="min-w-0 flex-1">
                <Kicker>{d.kicker}</Kicker>
                <Headline text={d.headline} max={26} min={15} lines={2} className="mt-0.5" />
                {d.deck && <span className="block mt-1 text-[14px] first-letter:uppercase" style={{ color: 'var(--ink-muted)' }}>{d.deck}</span>}
              </span>
            </PlaceLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
