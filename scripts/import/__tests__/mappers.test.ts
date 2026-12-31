// @vitest-environment node
// The mappers on the WP-12 fixtures, without a database: every source document is accounted
// for, rows land in the right tables with the right values, and every JSON value fits its schema.

import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROUND_ROBIN_DEFAULT, SWISS_DEFAULT } from '@/features/formats';
import * as s from '@/platform/db/schema';
import { jsonColumnSchemas, type Presentation } from '@/platform/db/schema/json';
import { getTableColumns, getTableName } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import { ImportContext } from '../context';
import { mapCapture } from '../map';
import { checkScore, type GameDraft } from '../mappers/games';
import type { MapState } from '../mappers/state';
import { readScopedCapture } from '../source';
import { TABLE_ORDER } from '../rows';

const FIXTURES = join(__dirname, '..', '..', '..', 'fixtures', 'exports');
const map = (slug: string, anonymize = false) => mapCapture(readScopedCapture(join(FIXTURES, slug)), null, { anonymize }, new Map());

const byId = (rows: Array<Record<string, unknown>>, id: string) => rows.find((r) => r.id === id)!;

/** Every jsonb value of every row parses with the column's schema in platform/db. */
function checkJson(rows: ReturnType<typeof map>['rows']): string[] {
  const problems: string[] = [];
  for (const table of TABLE_ORDER) {
    const columns = getTableColumns(table) as Record<string, PgColumn>;
    for (const [key, col] of Object.entries(columns)) {
      if (col.getSQLType() !== 'jsonb') continue;
      const schema = jsonColumnSchemas[`app.${getTableName(table as PgTable)}.${col.name}` as keyof typeof jsonColumnSchemas];
      for (const row of rows.get(table)) {
        if (row[key] === undefined || row[key] === null) continue;
        const r = schema.safeParse(row[key]);
        if (!r.success) problems.push(`${getTableName(table)}.${col.name}: ${r.error.issues[0].message}`);
      }
    }
  }
  return problems;
}

describe.each(['pdl-s2', 'wiosenna'])('mapping the %s fixture', (slug) => {
  const m = map(slug);

  it('accounts for every document of every collection', () => {
    for (const [kind, a] of m.ctx.accounts) {
      const sum = a.outcomes.mapped + a.outcomes.merged + a.outcomes.dropped + a.outcomes.unmapped;
      expect({ kind, sum }).toEqual({ kind, sum: a.read });
    }
    for (const [kind, docs] of m.capture.kinds) expect({ kind, read: m.ctx.accounts.get(kind)?.read ?? 0 }).toEqual({ kind, read: docs.length });
  });

  it('names every field it meets', () => {
    expect(m.ctx.findings.filter((f) => f.code === 'unknown-field')).toEqual([]);
  });

  it('gives JSON values that fit their schemas', () => {
    expect(checkJson(m.rows)).toEqual([]);
  });

  it('maps one row per team, roster entry, match and game', () => {
    const count = (kind: string) => m.capture.kinds.get(kind)?.length ?? 0;
    expect(m.rows.get(s.teams)).toHaveLength(count('teams'));
    expect(m.rows.get(s.teamMembers)).toHaveLength(count('teams.players'));
    expect(m.rows.get(s.matches)).toHaveLength(count('matches') + count('playoff_matches') - (slug === 'wiosenna' ? 11 : 0));
    expect(m.rows.get(s.ruleParagraphs)).toHaveLength(count('rules.paragraphs'));
  });

  it('refers only to users it creates as stubs', () => {
    const users = new Set(m.rows.get(s.users).map((u) => u.id));
    for (const t of m.rows.get(s.teams)) if (t.captainUserId) expect(users.has(t.captainUserId)).toBe(true);
    expect(m.rows.get(s.users).every((u) => u.isStub === true)).toBe(true);
  });
});

describe('pdl-s2 specifics', () => {
  const m = map('pdl-s2');

  it('is one Swiss stage with one group of every team, with the Swiss rules of today', () => {
    expect(m.rows.get(s.stages)).toEqual([expect.objectContaining({ id: 'qualifier', kind: 'swiss', ranking: SWISS_DEFAULT, defaultBestOf: 3 })]);
    const state = m.rows.get(s.stages)[0].state as { rounds: unknown[]; lanQualifier: { groupA: string[] } };
    expect(state.rounds).toHaveLength(3);
    expect(state.lanQualifier.groupA).toHaveLength(4);
    expect(m.rows.get(s.groupTeams)).toHaveLength(12);
  });

  it('keeps the LAN qualifier slot as the match code and leaves unplayed scores empty', () => {
    const scheduled = m.rows.get(s.matches).filter((r) => r.status === 'scheduled');
    expect(scheduled.length).toBe(5);
    expect(scheduled.every((r) => r.scoreA === null && r.scoreB === null)).toBe(true);
    expect(m.rows.get(s.matches).some((r) => r.code === 'o1')).toBe(true);
  });
});

describe('wiosenna specifics', () => {
  const m = map('wiosenna');
  const matches = m.rows.get(s.matches);

  it('is a group stage and a bracket, with the round-robin rules of today', () => {
    expect(m.rows.get(s.stages).map((r) => [r.id, r.kind, r.position])).toEqual([['groups', 'round_robin', 1], ['playoffs', 'bracket', 2]]);
    expect(m.rows.get(s.stages)[0].ranking).toEqual(ROUND_ROBIN_DEFAULT);
  });

  it('merges a bracket match with its mirror: structure from playoff_matches, schedule from the mirror', () => {
    const final = byId(matches, 'ub-r4-p1');
    expect(final).toMatchObject({ stageId: 'playoffs', groupId: null, bracketSide: 'final', code: 'GF', bestOf: 5, status: 'completed' });
    expect(byId(matches, 'ub-r1-p1')).toMatchObject({ nextWinnerMatchId: 'ub-r2-p1', nextWinnerSlot: 'a', scoreA: 0, scoreB: 2 });
    expect(byId(matches, 'ub-r1-p1').scheduledAt).toEqual(new Date('2026-07-12T19:00:00.000Z'));
  });

  it('turns a bye into a match with one team and status bye', () => {
    expect(byId(matches, 'ub-r1-p2')).toMatchObject({ status: 'bye', teamBId: null, scoreA: 1, scoreB: 0 });
  });

  it('imports a ban forfeit as a completed match with the forfeit set', () => {
    expect(byId(matches, '0pvEsvhHkepTYlbs9xoo')).toMatchObject({ status: 'completed', forfeitScope: 'series', forfeitReason: 'Team banned: Cheating' });
    expect(byId(matches, '0pvEsvhHkepTYlbs9xoo').forfeitTeamId).toBe(byId(matches, '0pvEsvhHkepTYlbs9xoo').teamAId);
  });

  it('gives forfeited games ids of their own and keeps their numbers', () => {
    const games = m.rows.get(s.games).filter((g) => g.matchId === 'F4w1tiQftjftGCRVnmfs');
    expect(games.find((g) => g.isForfeit)).toMatchObject({ id: 'F4w1tiQftjftGCRVnmfs-forfeit-1', number: 1, dotaMatchId: null, radiantWin: null });
    expect(new Set(m.rows.get(s.games).map((g) => g.id)).size).toBe(m.rows.get(s.games).length);
  });

  it('turns a reschedule map into a row, reading a time with no zone as Warsaw time', () => {
    const r = m.rows.get(s.rescheduleRequests).find((x) => x.matchId === '003TxGPQS5Rps8vUjZUM')!;
    expect(r).toMatchObject({ id: '003TxGPQS5Rps8vUjZUM-reschedule', proposedAt: new Date('2026-06-14T17:00:00.000Z') });
  });

  it('flags a completed match whose stored score is not the count of its games, and keeps the score', () => {
    const raw = mapCapture(readScopedCapture(join(FIXTURES, 'wiosenna')), null, { anonymize: false, corrections: [] }, new Map());
    const refs = raw.ctx.findings.filter((f) => f.kind === 'matches' && f.reason.startsWith('the stored score disagrees')).map((f) => f.ref).sort();
    expect(refs).toEqual(['HVwwRd87bSFsCzkph25p 1:2 vs games 1:1', 'cxozIoYGO0ViB55POI36 2:1 vs games 2:0', 'ub-r1-p3 2:1 vs games 2:0']);
    expect(byId(raw.rows.get(s.matches), 'HVwwRd87bSFsCzkph25p')).toMatchObject({ scoreA: 1, scoreB: 2 });
  });

  it('applies the owner\'s corrections to those three scores, so no stored score disagrees', () => {
    expect(m.ctx.findings.filter((f) => f.reason.startsWith('the stored score disagrees'))).toEqual([]);
    expect(byId(matches, 'HVwwRd87bSFsCzkph25p')).toMatchObject({ scoreA: 1, scoreB: 1, winnerTeamId: null });
    expect(byId(matches, 'cxozIoYGO0ViB55POI36')).toMatchObject({ scoreA: 2, scoreB: 0, winnerTeamId: 'VLI67jzh3hYFx9Eysnbn' });
    expect(byId(matches, 'ub-r1-p3')).toMatchObject({ scoreA: 2, scoreB: 0, winnerTeamId: 'u6kMrDWsUi2WF6GKhWH5' });
    expect(m.state.corrections.finish().map((o) => [o.id, o.status])).toEqual([
      ['wiosenna-b-chrupek-adas-draw', 'applied'], ['wiosenna-game-8910469903', 'applied'], ['wiosenna-b-puck-adas', 'applied'],
      ['wiosenna-game-8904592446', 'applied'], ['wiosenna-u1c-adas-dwa-razy', 'applied'], ['player-kildren', 'applied'], ['wiosenna-sponsor', 'applied'], ['wiosenna-prizes', 'applied'],
    ]);
  });

  it('names the sponsor and cuts its mark out of its own wordmark', () => {
    const { sponsor } = m.rows.get(s.tournaments).find((t) => t.slug === 'wiosenna')!.presentation as Presentation;
    expect(sponsor).toMatchObject({ name: 'Dream Machines', mark: { src: sponsor.slides.find((x) => x.type === 'image')!.content, ratio: 5 } });
  });

  it('takes a bracket match\'s finish time from its mirror when the bracket times are a bulk rewrite', () => {
    expect(byId(matches, 'ub-r1-p1').completedAt).toEqual(new Date('2026-07-12T21:43:24.991Z'));
    expect(m.ctx.findings.filter((f) => f.reason.startsWith('the bracket result time is a bulk rewrite')).map((f) => f.about?.matchId).sort())
      .toEqual(['ub-r1-p1', 'ub-r1-p3', 'ub-r1-p5', 'ub-r1-p7', 'ub-r2-p1', 'ub-r2-p2', 'ub-r2-p3', 'ub-r2-p4', 'ub-r3-p1', 'ub-r3-p2']);
    // A bye has no mirror time: its bracket time stays. The final shares that time with the byes,
    // which do not count, so it is no bulk rewrite and keeps its bracket time.
    expect(byId(matches, 'ub-r1-p2').completedAt).toEqual(new Date('2026-07-26T16:53:48.118Z'));
    expect(byId(matches, 'ub-r4-p1').completedAt).toEqual(new Date('2026-07-26T16:53:48.118Z'));
  });

  it('keeps each game stored under two matches under the playoff match it was played in, with its own performances', () => {
    const games = m.rows.get(s.games);
    expect(byId(games, '8910469903')).toMatchObject({ matchId: 'ub-r3-p1', number: 3 });
    expect(byId(games, '8904592446')).toMatchObject({ matchId: 'ub-r2-p2', number: 3 });
    expect(games.filter((g) => g.matchId === 'HVwwRd87bSFsCzkph25p')).toHaveLength(2);
    expect(m.rows.get(s.performances).filter((p) => p.gameId === '8910469903')).toHaveLength(10);
  });

  it('does not check a series with a forfeited game, nor one that is not completed', () => {
    const ctx = new ImportContext('t');
    const state = { ctx } as unknown as MapState;
    const game = (radiantWin: boolean | null, forfeit = false) => ({ forfeit, row: { radiantWin, radiantTeamId: 'a', direTeamId: 'b' } }) as unknown as GameDraft;
    const match = { id: 'm', status: 'completed', teamAId: 'a', teamBId: 'b', scoreA: 2, scoreB: 0 };
    checkScore(state, match, [game(true), game(true)]);
    checkScore(state, match, [game(null, true), game(true)]);
    checkScore(state, { ...match, status: 'scheduled' }, [game(false)]);
    expect(ctx.findings).toEqual([]);
    checkScore(state, match, [game(true), game(false)]);
    expect(ctx.findings.map((f) => f.ref)).toEqual(['m 2:0 vs games 1:1']);
  });

  it('drops the unused groups collection and keeps pick\'em baskets', () => {
    expect(m.ctx.accounts.get('groups')?.outcomes.dropped).toBe(2);
    expect(m.rows.get(s.pickemPicks)[0].predictions).toMatchObject({ kind: 'placement-baskets' });
  });

  it('blanks private contact fields when anonymizing', () => {
    const anon = map('wiosenna', true);
    expect(anon.rows.get(s.scrimSlots).every((r) => r.contact === null)).toBe(true);
    expect(anon.rows.get(s.teams).every((r) => r.captainDiscord === null)).toBe(true);
  });
});
