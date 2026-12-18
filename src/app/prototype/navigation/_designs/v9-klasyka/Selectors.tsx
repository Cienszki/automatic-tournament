'use client';

// Two selectors at the top of a page (WP-74), so a side navigation never has to list what the page
// already shows:
//   TeamPicker  Drużyny: every team's crest, sized by how many there are (large with full names for
//               a few, a compact grid with short names for many); a click opens the team.
//   StageFolder Tabela: the season's stages (Swiss, Tabela, LAN; or the groups and the playoffs) as
//               folder tabs (FolderTabs.tsx, WP-76; WP-74 drew them as text tabs), the current one
//               joining the table's panel; derived from tableItems, as v9's second row is.
// `&fill=32` repeats the season's teams up to 32, for screenshots of a large tournament.

import React from 'react';
import { cn } from '@/lib/utils';
import { useMyTeam, useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { TeamCrest } from '../../_shared/pieces/basics';
import { groupColor } from '../../_shared/pieces/GroupTable';
import { pathOf, type Place } from '../../_shared/places';
import type { Team } from '../../_shared/season/world';
import { Folder } from './FolderTabs';
import { same, tableItems } from './model';

/** The season's teams, or (prototype only, `&fill=N`) the same teams repeated up to N. */
export function usePickerTeams(): { team: Team; key: string }[] {
  const season = useSeason();
  const fill = Number(useNav().query('fill') ?? 0);
  const teams = season.teams.map((team) => ({ team, key: team.id }));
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

/** Tabela's stages as folder tabs over the table's panel; on a phone (its second row has the stages) the panel alone. */
export function StageFolder({ here, children }: { here: Place; children: React.ReactNode }) {
  const season = useSeason();
  const items = tableItems(season);
  if (items.length < 2) return <>{children}</>;
  const tabs = items.map((x) => {
    const group = x.place.kind === 'group' ? season.table(x.place.id)?.group : null;
    const color = group && season.has.divisions ? groupColor(group, true) : null;
    return {
      key: pathOf(x.place), to: x.place, current: same(x.place, here),
      label: <>{color && <span aria-hidden className="w-2 h-2 rotate-45 shrink-0" style={{ background: color }} />}{x.label}</>,
    };
  });
  return (
    // The full height, so a screen that fills its pane (the Swiss chart, a bracket) keeps its own size.
    <div className="h-full min-h-0 flex flex-col pt-4 max-lg:pt-0">
      <Folder tabs={tabs} label="Etapy" scroll className="flex-1 min-h-0 flex flex-col max-lg:[&>nav]:hidden" panelClassName="flex-1 min-h-0 pt-3">{children}</Folder>
    </div>
  );
}
