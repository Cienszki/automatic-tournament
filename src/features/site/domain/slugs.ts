// The readable names of teams and players in addresses (`/teams/psy/players/doge`), made from their
// names. Every reader of a tournament's teams works them out by this one rule, over the same rows in
// the same order, so an address is the same everywhere: the earliest registered team of a name keeps
// it, a later one gets `-2`, and a new sign-up never changes an address given before it. Pure.
//
// A team that changes its name changes its address; the address with its id keeps working for good
// (the team page sends it to the readable one).

import { slugify, uniqueSlug } from '@/platform/text';

export interface NamedTeam {
  id: string;
  name: string;
  registeredAt: Date | string;
}

/** Everyone who is or was in a team, without its coaches: one who left keeps the name they had. */
export interface NamedMember {
  id: string;
  teamId: string;
  steamId64: string | null;
  nickname: string;
  joinedAt: Date | string;
}

const time = (d: Date | string) => new Date(d).getTime();
const byAge = <T extends { id: string }>(when: (x: T) => Date | string) => (a: T, b: T) => time(when(a)) - time(when(b)) || (a.id < b.id ? -1 : 1);

/** A name in letters no address can hold (a name in Chinese) leaves the id. */
const baseOf = (name: string, id: string) => slugify(name) || slugify(id) || 'x';

/** Each team's slug by its id. Give every team of the tournament, whatever its status. */
export function teamSlugs(teams: readonly NamedTeam[]): Map<string, string> {
  const taken = new Set<string>();
  return new Map([...teams].sort(byAge((t) => t.registeredAt)).map((t) => [t.id, uniqueSlug(baseOf(t.name, t.id), taken)]));
}

/** Each member's slug by the member's id, unique in the team. A person who left and came back keeps one. */
export function playerSlugs(members: readonly NamedMember[]): Map<string, string> {
  const taken = new Map<string, Set<string>>();
  const people = new Map<string, string>();
  const out = new Map<string, string>();
  for (const m of [...members].sort(byAge((x) => x.joinedAt))) {
    const person = `${m.teamId}:${m.steamId64 ?? m.id}`;
    let slug = people.get(person);
    if (!slug) {
      const inTeam = taken.get(m.teamId) ?? new Set<string>();
      taken.set(m.teamId, inTeam);
      slug = uniqueSlug(baseOf(m.nickname, m.id), inTeam);
      people.set(person, slug);
    }
    out.set(m.id, slug);
  }
  return out;
}
