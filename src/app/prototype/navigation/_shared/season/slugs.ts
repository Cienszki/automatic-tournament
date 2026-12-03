// Readable ids for addresses. Stable: built from every row of the tournament, not from a moment.

const LETTERS: Record<string, string> = { ł: 'l', Ł: 'l', ø: 'o', đ: 'd', ß: 'ss' };

export function slugify(text: string): string {
  return text.replace(/[łŁøđß]/g, (c) => LETTERS[c]).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Gives every item its own slug; a second item with the same one gets `-2`. */
export function uniqueSlugs<T>(items: readonly T[], textOf: (item: T) => string, fallbackOf: (item: T) => string): Map<T, string> {
  const taken = new Set<string>();
  const out = new Map<T, string>();
  for (const item of items) {
    const base = slugify(textOf(item)) || slugify(fallbackOf(item)) || 'x';
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    taken.add(slug);
    out.set(item, slug);
  }
  return out;
}

/** Lower case without Polish marks, for searching: "Żółw" and "zolw" are the same. */
export const fold = (text: string): string => slugify(text).replace(/-/g, ' ');
