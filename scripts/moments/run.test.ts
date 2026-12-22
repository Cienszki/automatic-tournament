// @vitest-environment node
// Where db:moment decides it may write, with the database connection stubbed: a remote database
// without --staging is refused before connecting; with --staging the database must say it is
// staging; a local one is migrated and written. No real database is opened, and no staging.

import { describe, expect, it, vi } from 'vitest';
import type { Db } from '../../src/platform/db/types';
import type { OpenDatabase } from '../db/open';
import type { DatabaseTarget } from '../db/target';
import { runMoments } from './run';

const REMOTE = 'postgresql://postgres.abcdefgh:secret@aws-0-eu-central-1.pooler.supabase.com:6543/postgres';

function stubs(environment: string | null) {
  const opened: DatabaseTarget[] = [];
  const migrate = vi.fn(async () => {});
  const close = vi.fn(async () => {});
  const act = vi.fn(async () => 0);
  const open = vi.fn(async (target: DatabaseTarget): Promise<OpenDatabase> => {
    opened.push(target);
    return { db: {} as Db, target, migrate, close };
  });
  return { opened, migrate, close, act, deps: { open, readEnvironment: async () => environment, act, log: () => {}, env: {} } };
}

describe('db:moment decides where it may write', () => {
  it('refuses a remote database without --staging before connecting', async () => {
    const s = stubs('staging');
    await expect(runMoments(['--database', REMOTE, '--list'], s.deps)).rejects.toThrow(/db:moment refuses to write to a remote PostgreSQL/);
    expect(s.opened).toEqual([]);
  });

  it('refuses a remote database with --staging unless it says it is staging', async () => {
    for (const environment of ['production', null]) {
      const s = stubs(environment);
      await expect(runMoments(['--database', REMOTE, '--staging', '--list'], s.deps)).rejects.toThrow(/not "staging"/);
      expect(s.act).not.toHaveBeenCalled();
      expect(s.close).toHaveBeenCalled();
    }
  });

  it('writes to staging with --staging when the database says it is staging, without migrating it', async () => {
    const s = stubs('staging');
    expect(await runMoments(['--database', REMOTE, '--staging', '--tournament', 'pdl', '--at', 'stage'], s.deps)).toBe(0);
    expect(s.act).toHaveBeenCalledTimes(1);
    expect(s.migrate).not.toHaveBeenCalled();
  });

  it('migrates and writes a local database, and refuses one that says it is production', async () => {
    const s = stubs('local');
    await runMoments(['--database', 'postgres://postgres:postgres@127.0.0.1:54331/postgres', '--list'], s.deps);
    expect([s.migrate.mock.calls.length, s.act.mock.calls.length]).toEqual([1, 1]);
    const p = stubs('production');
    await expect(runMoments(['--database', 'pglite:.local/x', '--list'], p.deps)).rejects.toThrow(/db:moment refuses to write: the database says it is "production"/);
    expect(p.act).not.toHaveBeenCalled();
    expect(p.migrate).not.toHaveBeenCalled();
  });

  it('sends the ops secret only to a site on this machine unless --staging, and takes each option once', async () => {
    const s = stubs('local');
    await expect(runMoments(['--list', '--site', 'https://site.example.org'], s.deps)).rejects.toThrow(/refuses to send the ops secret to site.example.org/);
    await expect(runMoments(['--list', '--staging', '--site', 'http://staging.example.org'], s.deps)).rejects.toThrow(/staging site must be https/);
    await expect(runMoments(['--tournament', 'pdl', '--at', 'stage', '--slug', 'a', '--slug', 'b'], s.deps)).rejects.toThrow(/--slug is given twice/);
    expect(s.opened).toEqual([]);
    await runMoments(['--list', '--site', 'http://localhost:3300'], s.deps);
    expect(s.act).toHaveBeenCalledTimes(1);
  });
});
