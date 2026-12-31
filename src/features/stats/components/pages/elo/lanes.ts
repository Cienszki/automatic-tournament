// Where the lines and the labels of the Elo chart go, so that none covers another. Pure.

/** Lines at (nearly) one height run side by side, `gap` apart, around the height they share. */
export function lanes(ys: readonly number[], gap: number): number[] {
  const blocks: { ids: number[]; sum: number }[] = [];
  const top = (b: (typeof blocks)[number]) => b.sum / b.ids.length - ((b.ids.length - 1) / 2) * gap;
  for (const i of ys.map((_, k) => k).sort((p, q) => ys[p] - ys[q] || p - q)) {
    let b = { ids: [i], sum: ys[i] };
    while (blocks.length && top(blocks[blocks.length - 1]) + blocks[blocks.length - 1].ids.length * gap > top(b)) {
      const above = blocks.pop()!;
      b = { ids: [...above.ids, ...b.ids], sum: above.sum + b.sum };
    }
    blocks.push(b);
  }
  const out = [...ys];
  for (const b of blocks) b.ids.forEach((i, k) => { out[i] = top(b) + k * gap; });
  return out;
}

/** Labels pushed apart so none covers another; in the same order as given. */
export function apart(ys: readonly number[], gap: number, top: number, bottom: number): number[] {
  const o = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  o.forEach((x, k) => { x.y = Math.max(k ? o[k - 1].y + gap : top, x.y); });
  for (let k = o.length - 1; k >= 0; k--) o[k].y = Math.min(k < o.length - 1 ? o[k + 1].y - gap : bottom, o[k].y);
  const out = [...ys];
  for (const x of o) out[x.i] = x.y;
  return out;
}
