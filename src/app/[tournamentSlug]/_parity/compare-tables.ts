// Test helper: Tabela's view next to what the old site showed, as a list of differences. None is
// allowed: the owner's corrected scores are put into the old documents first (`withCorrections`).

import { bracketShape } from '@/features/formats';
import { chartOf, meeting, qualifierSections, type TablesView } from '@/features/tables';
import type { Difference } from './compare';
import type { OldCapture } from './old-capture';
import { oldBracket, oldMeetings, oldQualifier, oldRounds, oldTables } from './old-tables';

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

class Differences {
  readonly list: Difference[] = [];
  check(kind: string, what: string, old: unknown, now: unknown) {
    if (!same(old, now)) this.list.push({ kind, what, id: what, old, now });
  }
}

/** Every table in its order: the teams, their numbers, the marks. */
function tables(out: Differences, capture: OldCapture, view: TablesView) {
  const old = oldTables(capture);
  out.check('tables', capture.slug, old.map((t) => t.name.toLowerCase()).sort(), view.groups.map((g) => g.name.toLowerCase()).sort());
  for (const table of old) {
    const now = view.groups.find((g) => g.id === table.id);
    out.check('order', table.name, table.rows.map((r) => r.teamId), now?.rows.map((r) => r.teamId));
    table.rows.forEach((row, i) => {
      const r = now?.rows.find((x) => x.teamId === row.teamId);
      const numbers = r && {
        teamId: r.teamId, played: r.record.played, wins: r.record.wins, draws: r.record.draws, losses: r.record.losses, points: r.record.points,
        schedule: capture.type === 'swiss' ? r.record.buchholz : r.record.neustadtl, games: [r.record.gamesWon, r.record.gamesLost], mark: now?.marks[i]?.color ?? null,
      };
      out.check('row', `${table.name}, ${row.teamId}`, row, numbers);
    });
    for (const m of oldMeetings(capture, table.id)) {
      const found = now ? meeting(view, now.id, ...m.teams) : null;
      const score = found && found.scoreA !== null ? (found.a === m.teams[0] ? [found.scoreA, found.scoreB] : [found.scoreB, found.scoreA]) : null;
      out.check('meeting', `${table.name}, ${m.id}`, [m.id, m.score], [found?.id, score]);
    }
  }
}

function bracket(out: Differences, capture: OldCapture, view: TablesView) {
  const old = oldBracket(capture);
  out.check('bracket matches', capture.slug, old.map((m) => m.id).sort(), view.bracket.filter((m) => m.stageId).map((m) => m.id).sort());
  if (!old.length) return;
  const byId = new Map(view.bracket.map((m) => [m.id, m]));
  const shape = bracketShape(view.bracket);
  const placed = new Map(shape.placed.map((p) => [p.id, p]));
  for (const m of old) {
    const now = byId.get(m.id);
    out.check('bracket place', m.id, [m.side, m.round, m.position], now && [now.side, now.round, now.position]);
    out.check('bracket teams', m.id, m.teams, now && [now.a, now.b]);
    out.check('bracket score', m.id, [m.score, m.winner], now && [now.scoreA === null || now.status === 'bye' ? null : [now.scoreA, now.scoreB], now.winnerId]);
    for (const [to, result] of [[m.winnerTo, 'winner'], [m.loserTo, 'loser']] as const) {
      if (!to) continue;
      out.check(`bracket ${result} goes to`, m.id, { matchId: m.id, result }, byId.get(to[0])?.feeders[to[1]]);
      // On the page a match stands right of the ones its teams come from.
      if (result === 'winner') out.check('bracket column', m.id, true, (placed.get(to[0])?.col ?? 0) > (placed.get(m.id)?.col ?? 99));
    }
  }
}

function swiss(out: Differences, capture: OldCapture, view: TablesView) {
  const old = oldRounds(capture);
  const q = view.qualifier?.view;
  if (!old.length || !q) return out.check('qualifier', capture.slug, old.length > 0, !!q);
  const cells = chartOf(q).cells.flatMap((c) => c.buckets.flatMap((b) => b.matches.map((m) => ({ ...m, col: c.col, band: c.band, record: b.record }))));
  const before = (team: string, round: number, stage: string) => {
    const mine = old.filter((m) => m.round < round && m.stage === stage && m.teams.includes(team) && m.score);
    const won = mine.filter((m) => { const own = m.teams.indexOf(team); return m.score![own] > m.score![1 - own]; }).length;
    return `${won}–${mine.length - won}`;
  };
  for (const m of old) {
    const now = cells.find((c) => c.id === m.id);
    const records = [...new Set(m.teams.map((t) => before(t, m.round, m.stage)))].join(' / ');
    out.check('chart match', m.id, [m.round, m.stage, m.teams, m.score, records, m.stage === 'A' ? 'top' : 'bottom'], now && [now.col, now.stage, [now.a, now.b], now.state === 'played' ? [now.sa, now.sb] : null, now.record, now.band]);
  }
  out.check('chart matches', capture.slug, old.map((m) => m.id).sort(), cells.filter((c) => c.state !== 'future').map((c) => c.id).sort());
  // The tables of the qualifier: which there are, in which order their teams stand, where the line is.
  const sections = qualifierSections(view);
  const expected = oldQualifier(capture);
  out.check('qualifier tables', capture.slug, expected.map((s) => s.id), sections.map((s) => s.id));
  for (const s of expected) {
    const now = sections.find((x) => x.id === s.id);
    out.check('qualifier order', s.id, s.rows, now?.rows.map((r) => r.teamId));
    // The line under the whole table (owner, 2026-12-29) is new: the published tables had none.
    out.check('qualifier line', s.id, s.lines, now?.lines.filter((l) => l.after < now.rows.length).map((l) => [l.after, l.kind]));
  }
  // Each team's series and games over the committed rounds.
  for (const row of sections.flatMap((s) => s.rows)) {
    const mine = old.filter((m) => m.score && m.teams.includes(row.teamId)).map((m) => { const own = m.teams.indexOf(row.teamId); return [m.score![own], m.score![1 - own]]; });
    const sum = (i: number) => mine.reduce((n, s) => n + s[i], 0);
    out.check('qualifier row', row.teamId, [mine.filter(([a, b]) => a > b).length, mine.filter(([a, b]) => a < b).length, sum(0), sum(1)], [row.wins, row.losses, row.gamesWon, row.gamesLost]);
  }
  out.check('qualifier teams', capture.slug, oldTables(capture)[0].rows.map((r) => r.teamId).sort(), sections.flatMap((s) => s.rows.map((r) => r.teamId)).sort());
}

export function compareTables(capture: OldCapture, view: TablesView): Difference[] {
  const out = new Differences();
  tables(out, capture, view);
  bracket(out, capture, view);
  if (capture.type === 'swiss') swiss(out, capture, view);
  return out.list;
}
