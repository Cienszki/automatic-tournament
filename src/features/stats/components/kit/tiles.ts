// The largest tile, 16 by 9, with which every list of tiles fits its room: for each number of tiles in a
// row, what the width and the height leave for one, and the best of those. The style sheet has the room
// (`--room` by `--tall`), so the first paint is right at every size. Pure.

export function tileOf(lists: readonly number[], { gap, least, most }: { gap: number; least: number; most: number }): string {
  const each = Array.from({ length: 26 }, (_, i) => i + 4).map((n) => {
    const lines = lists.reduce((sum, length) => sum + Math.ceil(length / n), 0);
    return `min((var(--room) + ${gap}px) / ${n} - ${gap}px, (var(--tall) / ${Math.max(1, lines)} - ${gap}px) / .5625)`;
  });
  return `max(${least}px, min(${most}px, max(${each.join(', ')})))`;
}
