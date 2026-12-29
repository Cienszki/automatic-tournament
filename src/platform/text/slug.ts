// Text as a part of an address: lower case, a-z and digits, words joined with "-". Polish letters
// lose their marks. A match's slug is stored when it is made (drizzle/0002 says the same in SQL for the
// rows that were there before it); a team's and a player's are worked out from their names.

const LETTERS: Readonly<Record<string, string>> = { ł: 'l', Ł: 'l', ø: 'o', Ø: 'o', đ: 'd', Đ: 'd', ß: 'ss', æ: 'ae', Æ: 'ae', œ: 'oe', Œ: 'oe' };

export function slugify(text: string): string {
  return text.replace(/[łŁøØđĐßæÆœŒ]/g, (c) => LETTERS[c]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** `base`, or `base-2`, `base-3`… when it is taken; the result is added to `taken`. */
export function uniqueSlug(base: string, taken: Set<string>): string {
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  taken.add(slug);
  return slug;
}
