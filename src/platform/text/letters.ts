// The letters that stand for a team without a logo, the same wherever its crest is drawn.

/** A short form for a place too narrow for the name: the tag, else the initials. */
export function shortName(name: string, tag: string | null): string {
  if (tag) return tag;
  const words = name.split(/\s+/).filter(Boolean);
  return words.length > 1 ? words.map((w) => [...w][0]).join('').slice(0, 4) : [...name].slice(0, 4).join('');
}

/** The letters that stand for a missing logo, from the short form. */
export const lettersOf = (short: string): string => [...short].slice(0, 3).join('').toUpperCase();
