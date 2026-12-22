// @vitest-environment node
// The options of db:moment, and the rule that it never writes to production: a remote database
// needs --staging and must say it is staging; a database that says it is production is refused
// even on this machine. And it reads no .env file and no service account.

import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { parseDatabaseUrl } from '../db/target';
import { assertMayWriteMoments, parseMomentArgs } from './args';

const PRODUCTION = 'postgresql://postgres.abcdefgh:secret@aws-0-eu-central-1.pooler.supabase.com:6543/postgres';

describe('where db:moment may write', () => {
  it('refuses a non-local database without --staging, before connecting', () => {
    expect(() => assertMayWriteMoments(parseDatabaseUrl(PRODUCTION), { staging: false }, null)).toThrow(/Only a local database or staging \(with --staging\)/);
    expect(() => assertMayWriteMoments(parseDatabaseUrl('postgres://u:p@db.example.org:5432/x'), { staging: false }, null)).toThrow(/db:moment refuses/);
  });
  it('refuses a production database, with or without --staging, and wherever it is', () => {
    expect(() => assertMayWriteMoments(parseDatabaseUrl(PRODUCTION), { staging: true }, 'production')).toThrow(/not "staging"/);
    expect(() => assertMayWriteMoments(parseDatabaseUrl(PRODUCTION), { staging: true }, null)).toThrow(/missing/);
    expect(() => assertMayWriteMoments(parseDatabaseUrl(undefined), { staging: false }, 'production')).toThrow(/says it is "production"/);
    expect(() => assertMayWriteMoments(parseDatabaseUrl('postgres://u:p@localhost:5432/x'), { staging: false }, 'production')).toThrow(/production/);
  });
  it('allows a local database, and staging only when the database says so', () => {
    expect(() => assertMayWriteMoments(parseDatabaseUrl(undefined), { staging: false }, null)).not.toThrow();
    expect(() => assertMayWriteMoments(parseDatabaseUrl('postgres://u:p@127.0.0.1:54331/postgres'), { staging: false }, 'local')).not.toThrow();
    expect(() => assertMayWriteMoments(parseDatabaseUrl(PRODUCTION), { staging: true }, 'staging')).not.toThrow();
  });
  it('reads no .env file and no service account', () => {
    const dir = path.join(__dirname);
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))) {
      const text = fs.readFileSync(path.join(dir, file), 'utf8');
      expect(text, file).not.toMatch(/dotenv|\.env\.local|SERVICE_ACCOUNT|GOOGLE_APPLICATION_CREDENTIALS|firebase-admin/);
    }
  });
});

describe('the options', () => {
  it('copy, every moment, list and remove', () => {
    expect(parseMomentArgs(['--tournament', 'wiosenna', '--at', 'matchday'])).toMatchObject({ tournament: 'wiosenna', at: 'matchday', remove: false });
    expect(parseMomentArgs(['--tournament', 'pdl', '--every'])).toMatchObject({ every: true });
    expect(parseMomentArgs(['--list']).list).toBe(true);
    expect(parseMomentArgs(['--remove', '--all'])).toMatchObject({ remove: true, all: true });
    expect(parseMomentArgs(['--remove', '--slug', 'pdl-stage'])).toMatchObject({ remove: true, slug: 'pdl-stage' });
  });
  it('say what is missing', () => {
    expect(() => parseMomentArgs([])).toThrow(/--tournament is required/);
    expect(() => parseMomentArgs(['--tournament', 'pdl'])).toThrow(/--at or --every/);
    expect(() => parseMomentArgs(['--remove'])).toThrow(/--slug, --tournament or --all/);
    expect(() => parseMomentArgs(['--tournament', 'pdl', '--at'])).toThrow(/needs a value/);
    expect(() => parseMomentArgs(['--production'])).toThrow(/Unknown option --production/);
    expect(() => parseMomentArgs(['--tournament', 'pdl', '--every', '--at', 'stage'])).toThrow(/--every/);
  });
});
