// Etap turnieju on Start: the tournament's stages in order, with their dates where the data has them, and
// which one is on. Only real dates: nobody enters the draw's, so it is not a stage (NAVIGATION.md section
// 15). Which stage is on follows from the results alone; only the end of the sign-ups needs a clock, and the
// browser has it (`stagesNow`). Pure.

import type { SeasonMatch } from '@/features/schedule';
import type { TablesView } from '@/features/tables';
import { formatDay, formatDays } from '@/platform/format';

export type StageName = { kind: 'registration' | 'lan' | 'final' } | { kind: 'swiss'; rounds: number | null } | { kind: 'named'; name: string };
export type StageState = 'done' | 'now' | 'next';

export interface Stage {
  id: string;
  name: StageName;
  /** "22–26 cze", "2 sty"; null while no date is known. */
  dates: string | null;
  state: StageState;
}

export interface Registration { opensAt?: string; closesAt?: string }
export interface StageInput {
  view: TablesView;
  registration: Registration;
  status: string;
  /** Everything is played. */
  over: boolean;
}

interface Part { id: string; name: StageName; matches: SeasonMatch[]; /** One day is enough to say when it is: its first. */ oneDay?: boolean }

/** The bracket's final: the match nothing comes after, not the one for third place. */
const isFinal = (m: SeasonMatch) => m.nextWinner === null && m.side !== 'third_place';

function partsOf({ view }: StageInput): Part[] {
  const { season } = view.schedule;
  const { stages } = season;
  const real = (id: string) => season.matches.filter((m) => m.stageId === id && m.status !== 'bye');
  const parts: Part[] = [];
  for (const s of stages) {
    if (s.kind === 'swiss') {
      const matches = real(s.id);
      const planned = s.plannedRounds;
      const rounds = view.qualifier ? view.qualifier.view?.totalRounds ?? null : Math.max(planned ?? 0, ...matches.map((m) => m.round)) || null;
      parts.push({ id: s.id, name: { kind: 'swiss', rounds }, matches });
    } else if (s.kind !== 'bracket') parts.push({ id: s.id, name: { kind: 'named', name: s.name }, matches: real(s.id) });
  }
  if (!view.shape.lan && !view.shape.bracket) return parts;
  const bracket = view.bracket.filter((m) => m.status !== 'bye');
  const final = bracket.filter(isFinal);
  const before = bracket.filter((m) => !isFinal(m));
  const own = stages.find((s) => s.kind === 'bracket');
  parts.push({ id: own?.id ?? 'lan', name: view.shape.lan || !own ? { kind: 'lan' } : { kind: 'named', name: own.name }, matches: before });
  return [...parts, { id: 'final', name: { kind: 'final' }, matches: final, oneDay: true }];
}

function datesOf(part: Part, zone: TablesView['schedule']['season']): string | null {
  const known = part.matches.flatMap((m) => (m.at === null ? [] : [m.at]));
  if (!known.length) return null;
  const [from, to] = [Math.min(...known), Math.max(...known)];
  return part.oneDay ? formatDay(from, 'short', zone) : formatDays(from, to, 'short', zone);
}

function registrationDates({ opensAt, closesAt }: Registration, zone: TablesView['schedule']['season']): string | null {
  if (opensAt && closesAt) return formatDays(Date.parse(opensAt), Date.parse(closesAt), 'short', zone);
  const only = opensAt ?? closesAt;
  return only ? formatDay(Date.parse(only), 'short', zone) : null;
}

/** The stage of the match that is on, or of the next one; the first that is not over when nothing has a time yet. */
function currentPart(parts: readonly Part[], view: TablesView): number {
  const live = parts.findIndex((p) => p.matches.some((m) => m.status === 'live'));
  if (live >= 0) return live;
  const ahead = [...view.schedule.nextOf.values()].sort((a, b) => a.at! - b.at!)[0];
  const next = ahead ? parts.findIndex((p) => p.matches.some((m) => m.id === ahead.id)) : -1;
  return next >= 0 ? next : parts.findIndex((p) => p.matches.length === 0 || p.matches.some((m) => m.status === 'upcoming'));
}

export function stagesOf(input: StageInput): Stage[] {
  const { view, registration, status, over } = input;
  const { season } = view.schedule;
  const parts = partsOf(input);
  const dates = registrationDates(registration, season);
  const drawn = season.matches.length > 0;
  const signingUp = status === 'registration' && !drawn;
  const now = over || !drawn ? -1 : currentPart(parts, view);
  const stateOf = (i: number): StageState => (over || (now >= 0 && i < now) ? 'done' : i === now ? 'now' : 'next');
  return [
    // Sign-ups nobody gave dates for are said only while they are open.
    ...(dates !== null || signingUp ? [{ id: 'registration', name: { kind: 'registration' as const }, dates, state: signingUp ? 'now' as const : 'done' as const }] : []),
    ...parts.map((p, i): Stage => ({ id: p.id, name: p.name, dates: datesOf(p, season), state: stateOf(i) })),
  ];
}

/** The stages by the visitor's clock: sign-ups whose end has passed are over, whatever the organizer still has to do. */
export const stagesNow = (stages: readonly Stage[], closes: number | null, now: number | null): readonly Stage[] =>
  (closes !== null && now !== null && now >= closes ? stages.map((s) => (s.name.kind === 'registration' && s.state === 'now' ? { ...s, state: 'done' as const } : s)) : stages);
