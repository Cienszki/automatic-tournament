// Test helper: what the old schedule page showed. Its mapping, filter and grouping are ported from
// ce108a7:src/app/[tournamentSlug]/(legacy)/schedule/page.tsx, src/components/schedule/
// {MatchdayCarousel,SwissRoundCarousel,ChronologicalCarousel,ScheduleMatchCard}.tsx.

import { oldTime, type Data, type OldCapture } from './old-capture';

export interface OldCard {
  id: string;
  teams: [string, string];
  names: [string, string];
  logos: [string, string];
  /** 'live', 'completed' or anything else (a match to be played). */
  status: string;
  /** Null when the card showed the series length instead. */
  score: [number, number] | null;
  bestOf: number | null;
  /** Epoch milliseconds of the date on the card; null: "TBD". */
  at: number | null;
  /** Null: no playoff badge. */
  playoff: string | null;
  data: Data;
}

/** A set of matches the page showed together (a division of a matchday, a round, a calendar column), in order. */
export interface OldSet { key: string; cards: OldCard[]; byeTeams?: string[] }

const mapTeam = (teamData: unknown): Data =>
  (typeof teamData === 'object' && teamData !== null ? teamData as Data : { id: String(teamData), name: 'TBA', score: 0, logoUrl: '' });

function loadMatches(capture: OldCapture): Data[] {
  if (capture.legacy) {
    return capture.docs('matches').map(({ id, data }) => ({ id, ...data, scheduledFor: data.scheduledFor || data.scheduled_for }));
  }
  return capture.docs('matches').map(({ id, data }) => {
    const teamA = mapTeam(data.teamA);
    const teamB = mapTeam(data.teamB);
    return {
      id, teamA, teamB, teams: [teamA.id, teamB.id], status: data.status || 'scheduled',
      scheduledFor: data.scheduledFor || data.scheduled_for || '', schedulingStatus: data.schedulingStatus || 'unscheduled',
      deadline: data.deadline, completed_at: data.completed_at, scoreA: data.scoreA, scoreB: data.scoreB, round: data.round,
      matchday: data.matchday, group_id: data.group_id, bestOf: data.bestOf || 2, series_format: data.series_format,
      approvedStandins: data.approvedStandins, isPlayoff: data.isPlayoff, playoffCode: data.playoffCode, playoff_round: data.playoff_round,
      isSwissByeMatch: data.isSwissByeMatch,
    };
  });
}

function toCard(m: Data): OldCard {
  const done = m.status === 'completed' || m.status === 'live';
  return {
    id: m.id, teams: [m.teamA.id, m.teamB.id], names: [m.teamA.name, m.teamB.name], logos: [m.teamA.logoUrl ?? '', m.teamB.logoUrl ?? ''],
    status: m.status, score: done ? [m.teamA.score, m.teamB.score] : null, bestOf: done ? null : m.bestOf || 2,
    at: m.completed_at ? oldTime(m.completed_at) : oldTime(m.scheduledFor), playoff: m.isPlayoff ? m.playoffCode ?? '' : null, data: m,
  };
}

function leagueSets(matches: Data[], divisions: Data[]): OldSet[] {
  const rounds = [...new Set(matches.filter((m) => !m.isPlayoff).map((m) => m.round || 1))].sort((a, b) => a - b);
  const sets: OldSet[] = [];
  for (const r of [...rounds, ...(matches.some((m) => m.isPlayoff) ? ['playoffs'] : [])]) {
    const ofRound = matches.filter((m) => (r === 'playoffs' ? m.isPlayoff : !m.isPlayoff && (m.round || 1) === r));
    const days = new Map<number, Data[]>();
    ofRound.forEach((m) => {
      const day = r === 'playoffs' ? m.playoff_round || 1 : m.matchday || 1;
      days.set(day, [...(days.get(day) ?? []), m]);
    });
    for (const [day, list] of [...days].sort(([a], [b]) => a - b)) {
      const columns = r === 'playoffs' ? ['playoffs'] : divisions.map((d) => d.id);
      for (const id of columns) {
        const cards = list.filter((m) => r === 'playoffs' || (m.divisionId || m.group_id || 'unknown') === id);
        cards.sort((a, b) => (a.status === 'live' && b.status !== 'live' ? -1 : a.status !== 'live' && b.status === 'live' ? 1 : 0));
        sets.push({ key: `${r}/${day}/${id}`, cards: cards.map(toCard) });
      }
    }
  }
  return sets;
}

const time = (iso?: string | null) => (iso ? oldTime(iso) ?? 0 : 0);

function swissSets(matches: Data[]): OldSet[] {
  const byRound = new Map<number, { matches: Data[]; byeTeams: string[] }>();
  const playoffs: Data[] = [];
  matches.forEach((m) => {
    if (m.isPlayoff) return void playoffs.push(m);
    const round = m.round || m.matchday || 1;
    if (!byRound.has(round)) byRound.set(round, { matches: [], byeTeams: [] });
    const bucket = byRound.get(round)!;
    if (m.isSwissByeMatch) bucket.byeTeams.push((m.teamA?.name === 'BYE' ? m.teamB : m.teamA).name);
    else bucket.matches.push(m);
  });
  const rank = (m: Data) => (m.status === 'live' ? 0 : m.status === 'completed' ? 3 : m.scheduledFor ? 1 : 2);
  const sets: OldSet[] = [...byRound].sort(([a], [b]) => a - b).map(([round, bucket]) => ({
    key: String(round), byeTeams: bucket.byeTeams,
    cards: [...bucket.matches].sort((a, b) => rank(a) - rank(b) || (a.status === 'completed'
      ? time(a.completed_at) - time(b.completed_at) : time(a.scheduledFor) - time(b.scheduledFor))).map(toCard),
  }));
  if (playoffs.length) {
    sets.push({ key: 'playoffs', cards: [...playoffs].sort((a, b) => (a.playoff_round || 0) - (b.playoff_round || 0) || time(a.scheduledFor) - time(b.scheduledFor)).map(toCard) });
  }
  return sets;
}

function calendarSets(matches: Data[]): OldSet[] {
  const sorted = matches.filter((m) => m.scheduledFor).sort((a, b) => time(a.scheduledFor) - time(b.scheduledFor));
  const sets: OldSet[] = [];
  for (let i = 0; i < sorted.length; i += 5) sets.push({ key: String(i / 5), cards: sorted.slice(i, i + 5).map(toCard) });
  return sets;
}

export function oldSchedulePage(capture: OldCapture): OldSet[] {
  const fetched = loadMatches(capture);
  const valid = capture.type === 'swiss' ? fetched : fetched.filter((m) => m.scheduledFor && m.schedulingStatus !== 'unscheduled');
  if (capture.type === 'league') {
    const divisions = capture.docs('divisions').map((d): Data => ({ ...d.data, id: d.id })).sort((a, b) => (a.tier || 0) - (b.tier || 0));
    return leagueSets(valid, divisions);
  }
  return capture.type === 'swiss' ? swissSets(valid) : calendarSets(valid);
}
