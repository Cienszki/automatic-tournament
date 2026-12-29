// Where Tabela opens in this phase of the season, and which pages it has. Pure.

import type { Place, TablesDoor } from '@/features/site';

/** What the tournament's shell says of a stage (`TournamentShellRow.stages`). */
export interface StageSettings { kind: string; settings: unknown }

export interface TablesShape {
  /** The LAN qualifier: a seeded four, a Swiss and a final of four teams on a LAN. */
  lan: boolean;
  swiss: boolean;
  /** The bracket the organizer shows; null when there is none, or it is hidden. */
  bracket: { type: 'single' | 'double'; teams: number } | null;
}

export function shapeOf(stages: readonly StageSettings[]): TablesShape {
  const swiss = stages.find((s) => s.kind === 'swiss');
  const lan = (swiss?.settings as { format?: string } | undefined)?.format === 'lan-qualifier';
  const bracket = stages.find((s) => s.kind === 'bracket')?.settings as { type?: 'single' | 'double'; teams?: number; visible?: boolean } | undefined;
  return { lan, swiss: !!swiss, bracket: bracket?.visible ? { type: bracket.type ?? 'single', teams: bracket.teams ?? 0 } : null };
}

type Played = { stageKind: string; status: string };

/** Whether the playoffs are what the season is about now: one was started, or every match before them is over. */
export function playoffsStarted(matches: readonly Played[]): boolean {
  const bracket = matches.filter((m) => m.stageKind === 'bracket' && m.status !== 'bye');
  const before = matches.filter((m) => m.stageKind !== 'bracket');
  return bracket.some((m) => m.status !== 'upcoming') || (bracket.length > 0 && before.length > 0 && before.every((m) => m.status === 'done' || m.status === 'bye'));
}

/** What the rail's word opens: the bracket once the playoffs start, a Swiss's own chart before, else the tables. */
export function tablesDoor(shape: TablesShape, matches: readonly Played[]): TablesDoor {
  if ((shape.lan || shape.bracket) && playoffsStarted(matches)) return shape.lan ? 'lan' : 'bracket';
  return shape.swiss ? 'swiss' : 'tables';
}

/** Tabela's pages in the order of their tabs. */
export function tablesPlaces({ lan, swiss, bracket }: TablesShape): Place[] {
  return [
    ...(swiss ? [{ kind: 'swiss' } as const] : []),
    { kind: 'tables' },
    ...(lan ? [{ kind: 'lan' } as const] : bracket ? [{ kind: 'bracket' } as const] : []),
  ];
}
