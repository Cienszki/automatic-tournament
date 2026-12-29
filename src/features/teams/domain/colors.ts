// The one colour of each team, everywhere it stands: its logo's, or one of a palette for a team whose
// logo is grey or missing. Pure.

export interface ColorInput {
  id: string;
  registeredAt: string;
  /** The colour measured in the logo it has now. */
  logoColor: string | null;
}

const PALETTE = [
  'hsl(2 60% 54%)', 'hsl(211 80% 56%)', 'hsl(95 50% 45%)', 'hsl(28 82% 58%)', 'hsl(280 60% 60%)', 'hsl(180 65% 40%)',
  'hsl(330 75% 62%)', 'hsl(145 55% 42%)', 'hsl(250 60% 64%)', 'hsl(44 74% 55%)',
];

/** Closer hues than this look like one colour on two stripes side by side. */
const APART = 25;

const hueOf = (color: string): number | null => { const m = /^hsl\((\d+)/.exec(color); return m ? Number(m[1]) : null; };

function alike(a: string, b: string): boolean {
  const x = hueOf(a), y = hueOf(b);
  if (x === null || y === null) return a === b;
  const d = Math.abs(x - y);
  return Math.min(d, 360 - d) < APART;
}

function hash(id: string): number {
  let h = 7;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * Give the teams in the order they stand beside each other. A palette colour is picked by the team's
 * id, passing over those its neighbours have. The teams get theirs in the order they signed up, so a
 * later sign-up never changes the colour of a team that is there.
 */
export function teamColors(inOrder: readonly ColorInput[]): Map<string, string> {
  const colors: (string | undefined)[] = inOrder.map(() => undefined);
  const bySignUp = inOrder.map((t, i) => ({ t, i })).sort((a, b) => (a.t.registeredAt < b.t.registeredAt ? -1 : a.t.registeredAt > b.t.registeredAt ? 1 : a.t.id < b.t.id ? -1 : 1));
  for (const { t, i } of bySignUp) {
    let left = i - 1, right = i + 1;
    while (left >= 0 && !colors[left]) left--;
    while (right < colors.length && !colors[right]) right++;
    const beside = [colors[left], colors[right]].filter((c) => c !== undefined);
    const own = PALETTE.map((_, k) => PALETTE[(hash(t.id) + k) % PALETTE.length]);
    colors[i] = t.logoColor ?? own.find((c) => !beside.some((b) => alike(b, c))) ?? own[0];
  }
  return new Map(inOrder.map((t, i) => [t.id, colors[i]!]));
}
