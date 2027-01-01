// Start of a tournament (NAVIGATION.md section 15), put together once on the server from what the schedule,
// the tables, the teams, the statistics and the prizes already know. Plain JSON: the browser adds its clock,
// the live scores and who is looking (`momentNow`, `stagesNow`, `resultsNow`, `shortTable`). Pure.

import { playoffsStarted, type TablesView } from '@/features/tables';
import { METRICS, newestRecords } from '@/features/stats';
import { faceOf, startTeams, teamCards, type Face, type StartTeam, type TeamCard } from './teams';
import { signUps, takesPart, type Season as TeamsSeason } from '@/features/teams';
import type { TournamentShellRow } from '@/features/tournaments';
import { formatDate, formatDay } from '@/platform/format';
import { bestFive, lastCards, pickemTeaser, type FanCard, type FantasyPick, type PickemTeaser, type WinnerPicks } from './games';
import { startHero, startWords, type StartHero, type StartWords } from './hero';
import { liveLines, matchLine, nextLines, results, type LineWords, type MatchLine, type Results } from './lines';
import type { Champion, Moments } from './moment';
import { stageNow, type StageNow } from './now';
import { stagesOf, type Stage } from './stages';

export type Phase = 'registration' | 'draw' | 'stage' | 'playoffs' | 'over';

export interface RecordCard {
  value: string;
  /** What it counts ("Zabójstwa"); null for the fastest win. */
  label: string | null;
  heroId: number;
  holder: { kind: 'team'; team: string } | ({ kind: 'player' } & Face);
  opponent: string | null;
  /** "14 marca". */
  date: string;
}

/** One of the one or two prizes that stand on Start itself: with more they have a page of their own. */
export interface PrizeLine { id: string; title: string; /** Nothing but money: written large. */ cash: boolean; items: { name: string; quantity: number; image: string | null }[]; /** Who won it. */ team: string | null }

export interface StartPage {
  phase: Phase;
  /** The tournament's time zone. */
  zone: string;
  hero: StartHero;
  words: StartWords;
  teams: StartTeam[];
  moments: Moments;
  stages: Stage[];
  /** When the sign-ups end, in epoch milliseconds, while they are open. */
  closes: number | null;
  now: StageNow | null;
  results: Results;
  cards: TeamCard[];
  record: RecordCard | null;
  pickem: PickemTeaser | null;
  fantasy: FantasyPick[] | null;
  deck: FanCard[];
  /** Matches to come that nobody casts, for a caster: the first of them and how many. */
  uncast: { count: number; lines: MatchLine[] };
  prizes: PrizeLine[];
  /** Prizes have a page of their own. */
  prizesPage: boolean;
}

export interface StartInput { shell: TournamentShellRow; season: TeamsSeason; view: TablesView; picks: WinnerPicks; prizes: { lines: PrizeLine[]; page: boolean } }

/** The team that won the tournament, once nothing is left to play; null before. */
export function championOf(season: TeamsSeason, view: TablesView): string | null {
  const ahead = view.schedule.season.matches.some((m) => m.status === 'live' || m.status === 'upcoming');
  if (ahead && !season.over) return null;
  const first = Object.entries(season.places ?? {}).find(([, [from, to]]) => from === 1 && to === 1)?.[0];
  return view.champion ?? first ?? null;
}

export function phaseOf({ shell, season, view }: Pick<StartInput, 'shell' | 'season' | 'view'>): Phase {
  if (!season.drawn) return shell.status === 'registration' ? 'registration' : 'draw';
  if (season.over || championOf(season, view)) return 'over';
  return playoffsStarted(view.schedule.season.matches) ? 'playoffs' : 'stage';
}

function finalOf(view: TablesView, champion: string): Champion['final'] {
  const m = view.bracket.find((x) => x.status === 'done' && x.winnerId === champion && x.nextWinner === null && x.side !== 'third_place');
  const loser = m && (m.a === champion ? m.b : m.a);
  if (!m || !loser || m.scoreA === null || m.scoreB === null) return null;
  return { id: m.slug, loser, score: m.a === champion ? `${m.scoreA}:${m.scoreB}` : `${m.scoreB}:${m.scoreA}` };
}

function beforeOf({ shell, season }: Pick<StartInput, 'shell' | 'season'>): Moments['before'] {
  const signed = signUps(season, shell.settings.registration, (iso) => `${formatDay(iso, 'long', shell)}, ${formatDate(iso, 'time', shell)}`);
  if (!signed) return null;
  const teams = season.rows.teams.filter(takesPart).sort((a, b) => (a.registeredAt < b.registeredAt ? 1 : -1));
  return {
    open: signed.open, closes: signed.closes ? Date.parse(signed.closes.at) : null, closesWords: signed.closes?.when ?? null,
    latest: teams.slice(0, 8).map((t) => t.id), count: signed.taken, places: signed.places,
  };
}

function recordCard({ shell, season }: Pick<StartInput, 'shell' | 'season'>): RecordCard | null {
  const [r] = season.model ? newestRecords(season.model, 1) : [];
  if (!r) return null;
  const member = r.holder.kind === 'player' ? season.rows.members.find((m) => m.steamId64 === r.holder.id) : undefined;
  return {
    value: r.text, label: r.key === 'fastestWin' ? null : METRICS[r.key].label, heroId: r.heroId, date: formatDay(r.at, 'long', shell),
    holder: r.holder.kind === 'team' ? { kind: 'team', team: r.holder.id } : { kind: 'player', ...faceOf(shell.theme, r.holder.name, member?.avatarUrl ?? null) },
    opponent: season.teamById.get(r.opponentId)?.name.trim() ?? null,
  };
}

export function buildStart({ shell, season, view, picks, prizes }: StartInput, words: LineWords): StartPage {
  const { schedule } = view;
  const { registration } = shell.settings;
  const { features, theme } = shell;
  const phase = phaseOf({ shell, season, view });
  const champion = championOf(season, view);
  const before = beforeOf({ shell, season });
  const uncast = schedule.season.matches.filter((m) => m.status === 'upcoming' && m.at !== null && m.a && m.b && m.casters.length === 0).sort((a, b) => a.at! - b.at!);
  return {
    phase, zone: shell.timeZone, hero: startHero(shell.presentation, theme, shell.name), words: startWords(shell.presentation, shell), teams: startTeams(season, shell.locale, theme),
    moments: { before, live: liveLines(schedule, words), champion: champion ? { team: champion, final: finalOf(view, champion) } : null, next: nextLines(schedule, words) },
    stages: stagesOf({ view, registration, status: shell.status, over: phase === 'over' }), closes: before?.closes ?? null,
    now: stageNow({ view, places: season.places ?? {}, drawn: season.drawn, over: phase === 'over' }, words),
    results: results(schedule, words), cards: teamCards(season, view, theme, { champion, stage: phase === 'stage' }), record: recordCard({ shell, season }),
    pickem: features.pickem.enabled ? pickemTeaser(season, picks, { champion, deadline: features.pickem.submissionDeadline }) : null,
    fantasy: features.fantasy.enabled ? bestFive(season, schedule, theme) : null, deck: features.cards.enabled ? lastCards(season.model, shell.formatPreset) : [],
    uncast: { count: uncast.length, lines: uncast.slice(0, 4).map((m) => matchLine(schedule, m, words)) },
    prizes: prizes.lines, prizesPage: prizes.page,
  };
}

