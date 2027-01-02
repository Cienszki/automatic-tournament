// @vitest-environment node
// Next stores the answer of every address of a static page, whatever it says, so a page whose address holds
// a name must count the names nobody has (load-shell.ts). Each such page is listed here with what its names
// are checked against; a new one fails until it is looked at.

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const APP = join(process.cwd(), 'src/app');
const files = readdirSync(APP, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.')).map((f) => join(APP, f));
const isStored = (file: string) => /export const dynamic = 'force-static'|export (async )?function generateStaticParams/.test(readFileSync(file, 'utf8'));

/** Names a page's address may hold, and the code that counts the others. */
const NAMED: Record<string, { names: string; counts: string }> = {
  '(site)/(tables)/tables/[group]/page.tsx': { names: 'a group’s name or id', counts: 'nothingHere(' },
  '(site)/@sheet/(.)matches/[matchId]/page.tsx': { names: 'a match’s name or id', counts: 'MatchInSheet' },
  '(site)/@sheet/matches/[matchId]/page.tsx': { names: 'a match’s name or id', counts: 'MatchInSheet' },
  '(site)/matches/[matchId]/page.tsx': { names: 'a match’s name or id', counts: 'nothingHere(' },
  '(site)/prep/[us]/[them]/page.tsx': { names: 'two teams by name or id', counts: 'nothingHere(' },
  '(site)/rules/[section]/page.tsx': { names: 'a section’s name or id', counts: 'RulesPage' },
  '(site)/schedule/[step]/page.tsx': { names: 'a step, or a day of the season', counts: 'nothingHere(' },
  '(site)/teams/[teamId]/page.tsx': { names: 'a team’s name or id', counts: 'nothingHere(' },
  '(site)/teams/[teamId]/players/[playerId]/page.tsx': { names: 'a team and a player in it, by name or id', counts: 'nothingHere(' },
};

describe('the addresses Next stores', () => {
  const stored = files.filter(isStored).map((f) => relative(APP, f).replaceAll('\\', '/'));
  const open = stored.filter((f) => /\[/.test(f));

  it('all stand under a tournament, whose own name the layout and the preview image check', () => {
    expect(open.length).toBeGreaterThan(30);
    expect(open.filter((f) => !f.startsWith('[tournamentSlug]/'))).toEqual([]);
    for (const [file, counts] of [['layout.tsx', 'return noTournament('], ['opengraph-image.tsx', 'await countNoTournament(']]) expect(readFileSync(join(APP, '[tournamentSlug]', file), 'utf8')).toContain(counts);
  });

  // `/icon%2Epng` is a tournament's address to Next and the picture's to its store. One word is guarded
  // (`oddAddressRedirects`, platform/routing); a deeper address is not, so nothing may stand beside a name there.
  it('have nothing with a name of its own beside a name, below the tournament’s', () => {
    const places = files.filter((f) => /[\\/](page|route|opengraph-image)\.tsx?$/.test(f)).map((f) => relative(APP, f).replaceAll('\\', '/').replace(/\/(page|route)\.tsx?$/, '').replace(/\.tsx?$/, ''))
      .filter((f) => f.startsWith('[tournamentSlug]/')).map((f) => f.split('/').filter((part) => !/^(\(\w+\)|@\w+)$/.test(part)));
    const beside = places.flatMap((place) => place.flatMap((part, i) => (i > 0 && part.startsWith('[')
      ? places.filter((other) => other.length > i && other.slice(0, i).join('/') === place.slice(0, i).join('/') && !other[i].startsWith('[')).map((other) => `${place.join('/')} beside ${other.join('/')}`) : [])));
    expect(places.length).toBeGreaterThan(30);
    expect(beside).toEqual([]);
  });

  it('count every name nobody has', () => {
    const named = open.map((f) => f.slice('[tournamentSlug]/'.length)).filter((f) => f.includes('['));
    expect(named.sort()).toEqual(Object.keys(NAMED).sort());
    for (const file of named) expect(readFileSync(join(APP, '[tournamentSlug]', file), 'utf8'), file).toContain(NAMED[file].counts);
    for (const file of ['rules/RulesPage.tsx', 'matches/sheet.tsx']) expect(readFileSync(join(APP, '[tournamentSlug]/(site)', file), 'utf8'), file).toMatch(/nothingHere\(|countUnknown\(/);
  });
});
