'use client';

// The selectors of a page, so the rail never has to list what the page already shows:
//   TeamPicker  Drużyny on a narrow window: every team's crest, sized by how many there are (large with
//               full names for a few, a compact grid with short names for many); a click opens the team.
//   PageTabs    Terminarz, Tabela and Statystyki (WP-80): one selector, the folder tabs of
//               FolderTabs.tsx, which the frame draws at one fixed place above the page, on a computer
//               and on a phone alike, so moving between pages and their tabs never moves it.
// `&fill=32` repeats the season's teams up to 32, for screenshots of a large tournament.

import React from 'react';
import { cn } from '@/lib/utils';
import { useMyTeam, useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { TeamCrest } from '../../_shared/pieces/basics';
import { pathOf, type Place } from '../../_shared/places';
import { teamsInOrder } from '../../_shared/season/order';
import type { Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { FolderTabs, type FolderTab } from './FolderTabs';
import { categoryOf, same, tableItems, wordOf } from './model';
import { unitIndexOf } from './navigation';
import { useStatsCategories } from './Rows';
import { DayStrip } from './ScheduleVersions';
import { schedSteps, stepAt, useSchedVersion } from './scheduleCut';

/** The season's teams, or (prototype only, `&fill=N`) the same teams repeated up to N. */
export function usePickerTeams(): { team: Team; key: string }[] {
  const season = useSeason();
  const fill = Number(useNav().query('fill') ?? 0);
  const teams = teamsInOrder(season).map((team) => ({ team, key: team.id }));
  if (!teams.length || !(fill > teams.length)) return teams;
  return Array.from({ length: Math.min(fill, 64) }, (_, i) => ({ team: teams[i % teams.length].team, key: `${teams[i % teams.length].key}~${i}` }));
}

/** How the picker draws n teams: the crest's size, the name's size and lines, and each cell's least width. */
function sizing(n: number): { crest: number; text: number; lines: number; cell: number; short: boolean } {
  if (n <= 8) return { crest: 60, text: 13.5, lines: 2, cell: 150, short: false };
  if (n <= 16) return { crest: 46, text: 12, lines: 2, cell: 112, short: false };
  return { crest: 36, text: 11, lines: 1, cell: 82, short: true };
}

/** Drużyny's team selector: every crest visible, the chosen team lit, the visitor's own team marked. */
export function TeamPicker({ selected, className }: { selected: string | null; className?: string }) {
  const mine = useMyTeam()?.id;
  const teams = usePickerTeams();
  if (teams.length < 2) return null;
  const s = sizing(teams.length);
  return (
    <ul className={cn('v9-teampick grid gap-x-1 gap-y-1', className)} style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${s.cell}px, 1fr))` }}>
      {teams.map(({ team, key }) => {
        // Repeated by `fill`, only the team's first crest is the chosen one.
        const on = team.id === selected && teams.find((x) => x.team.id === team.id)?.key === key;
        return (
          <li key={key} className="min-w-0">
            <PlaceLink to={team.place} title={team.name} aria-current={on ? 'page' : undefined} className="v9-teampick-item">
              <span className="relative grid place-items-center" style={{ width: s.crest, height: s.crest }}>
                {on && <span aria-hidden className="absolute inset-[-18%] rounded-full" style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--team, var(--accent)) 50%, transparent), transparent 70%)' }} />}
                <TeamCrest team={team} size={s.crest} className="relative" />
              </span>
              <span className={cn('w-full text-center font-semibold leading-tight', s.lines === 1 ? 'truncate' : 'line-clamp-2')} style={{ fontSize: s.text }}>
                {s.short ? team.tag || team.name : team.name}
              </span>
              <span aria-hidden className="v9-teampick-bar" data-mine={team.id === mine ? '' : undefined} />
            </PlaceLink>
          </li>
        );
      })}
    </ul>
  );
}

// -- The page's folder tabs, drawn by the frame ---------------------------------------------------

/** One row of tabs, with its name for the screen reader; or a selector of its own in the same place. */
export interface TabRow { label: string; tabs: FolderTab[]; own?: React.ReactNode }

/**
 * The rows of folder tabs of the page under everything: Terminarz its rounds (or days), Tabela its
 * stages, Statystyki its categories and the current category's pages. Null where a page has none.
 */
export function usePageTabs(here: Place): TabRow[] | null {
  const season = useSeason();
  const cats = useStatsCategories();
  const sched = useSchedVersion();
  switch (wordOf(here)) {
    case 'schedule': {
      if (sched) {
        // An MMR-limited tournament: the tabs are the steps of the version on screen (scheduleCut.ts).
        if (sched > 3 || !season.units.length) return null;
        const unit = here.kind === 'schedule' ? here.unit : undefined;
        if (sched === 2) return [{ label: shared('places.schedule'), tabs: [], own: <DayStrip unit={unit} /> }];
        const steps = schedSteps(season, sched);
        const now = stepAt(season, steps, unit);
        return [{ label: shared('places.schedule'), tabs: steps.map((s, i) => ({ key: s.key, to: s.place, current: i === now, label: s.label, title: s.title, dot: s.matches.some((m) => m.status === 'live') })) }];
      }
      const at = unitIndexOf(season, here);
      if (!season.units.length || at < 0) return null;
      return [{
        label: shared('places.schedule'),
        tabs: season.units.map((u, i) => ({
          key: u.key, to: u.place, current: i === at, group: u.group, title: u.label, label: u.label,
          dot: u.matches.some((m) => m.status === 'live'),
        })),
      }];
    }
    case 'tables': {
      // WP-83: no tab for each group. "Grupy" draws every group side by side with its lines, and a
      // group's name there opens its own page (with the crossbox), under the same tab.
      const items = tableItems(season).filter((x) => x.place.kind !== 'group');
      if (items.length < 2) return null;
      const at = here.kind === 'group' ? { kind: 'tables' } as Place : here;
      return [{
        label: shared('places.table'),
        tabs: items.map((x) => ({ key: pathOf(x.place), to: x.place, current: same(x.place, at), label: x.label })),
      }];
    }
    case 'stats': {
      const id = categoryOf(here) ?? 'overview';
      const category = cats.find((c) => c.id === id) ?? cats[0];
      if (!category) return null;
      const isHere = (p: Place) => same(p, here) || (p.kind === 'prep' && here.kind === 'prep');
      return [
        { label: shared('places.stats'), tabs: cats.map((c) => ({ key: c.id, to: c.pages[0].place, current: c.id === category.id, label: c.label })) },
        { label: category.label, tabs: category.pages.map((p) => ({ key: pathOf(p.place), to: p.place, current: isHere(p.place), label: p.title })) },
      ];
    }
    default: return null;
  }
}

/** The page's folder tabs: one row, or two on Statystyki (its categories, then the category's pages). */
export function PageTabs({ rows }: { rows: TabRow[] }) {
  return (
    <>
      {rows.map((row, i) => row.own ? <nav key={i} aria-label={row.label}>{row.own}</nav> : <FolderTabs key={i} level={i === 0 ? 1 : 2} tabs={row.tabs} label={row.label} />)}
    </>
  );
}
