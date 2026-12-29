// A group's address: its name as a slug (`grupa-a`, `elite`). Two groups of one name are told apart
// by a number, in the organizer's order. Pure.

import { slugify, uniqueSlug } from '@/platform/text';

/** The groups with their slugs; `groups` in the order they stand. */
export function withSlugs<T extends { name: string }>(groups: readonly T[]): (T & { slug: string })[] {
  const taken = new Set<string>();
  return groups.map((g) => ({ ...g, slug: uniqueSlug(slugify(g.name) || 'group', taken) }));
}

/** The group an address names: its slug, else its id (the addresses from before the slugs). */
export function groupAt<T extends { id: string; slug: string }>(groups: readonly T[], address: string): T | null {
  return groups.find((g) => g.slug === address) ?? groups.find((g) => g.id === address) ?? null;
}
