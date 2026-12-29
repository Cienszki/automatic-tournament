import { describe, expect, it } from 'vitest';
import { bracketShape, type BracketShape } from '@/features/formats';
import { CARDS, cardHeight, firstRow, fitCss, fitRules, fixedHeight, JUMP, slotsOf } from './fit';
import { doubleBracket, singleBracket } from './testing';

/** Wild cards before a double bracket: an imported tournament of 22 teams has this shape. */
const wild = (): BracketShape => bracketShape([...doubleBracket(8), ...[1, 2].map((n) => ({ id: `w${n}`, side: 'wildcard', round: 1, position: n, nextWinner: `l-1-${n}` }))]);
const SHAPES: [string, BracketShape][] = [
  ['4 teams', bracketShape(singleBracket(4))], ['4 teams and a third place', bracketShape(singleBracket(4, true))], ['8 teams', bracketShape(singleBracket(8))],
  ['16 teams', bracketShape(singleBracket(16))], ['32 teams', bracketShape(singleBracket(32))], ['8 teams, double', bracketShape(doubleBracket(8))],
  ['16 teams, double', bracketShape(doubleBracket(16))], ['32 teams, double', bracketShape(doubleBracket(32))], ['wild cards and a double bracket', wild()],
];
/** The panes of the usual windows, without the frame, and some between them. */
const PANES = [640, 760, 900, 1100, 1250, 1340, 1440, 1600].flatMap((w) => [480, 560, 700, 820, 860, 1000, 1200].map((h) => ({ w, h })));

/** What the browser does with the rules, in numbers: the last one that applies, and the size of a unit. */
function drawn(shape: BracketShape, { w, h }: { w: number; h: number }) {
  const rule = fitRules(shape).filter((r) => r.minWidth <= w && r.minHeight <= h).pop();
  if (!rule) return null;
  const c = CARDS[rule.cards];
  const wide = shape.cols * c.card + (shape.cols - 1) * c.gap;
  const third = shape.placed.find((p) => p.section === 'third');
  const pitch = cardHeight(c) + c.space;
  const tall = Math.max(fixedHeight(shape) + slotsOf(shape) * pitch, third ? firstRow(shape) + third.y * pitch + third.drop * JUMP + 1.5 * cardHeight(c) + 60 : 0);
  const zoom = rule.scroll ? Math.min(1.1, w / wide) : Math.min(Math.max(1.8, Math.min(w / 800, 2.43)), w / wide, h / tall);
  return { ...rule, zoom, text: zoom * c.font, wide: wide * zoom, tall: tall * zoom };
}

/** The prototype's own choice (`fit` in BracketScreens.tsx), which measured the pane in the browser. */
function prototypeText(shape: BracketShape, box: { w: number; h: number }): number | null {
  const cap = 1.8 * Math.max(1, Math.min(1.35, box.w / 1440));
  const width = (c: (typeof CARDS)[number]) => shape.cols * c.card + (shape.cols - 1) * c.gap;
  const tried = CARDS.map((c) => Math.min(cap, box.w / width(c), box.h / (fixedHeight(shape) + slotsOf(shape) * (cardHeight(c) + c.space))) * c.font);
  const best = tried.find((x) => x >= 12.4) ?? Math.max(...tried);
  if (best >= 10) return best;
  const c = CARDS[box.w / width(CARDS[2]) >= 0.86 ? 2 : 4];
  const text = Math.min(1.1, box.w / width(c)) * c.font;
  return text < 8.6 ? null : text;
}

describe('the size of a bracket', () => {
  it.each(SHAPES)('%s: fits every pane, readable, or scrolls down, or is a list', (_, shape) => {
    for (const pane of PANES) {
      const d = drawn(shape, pane);
      if (!d) continue;
      expect(d.wide, `${pane.w}x${pane.h}`).toBeLessThanOrEqual(pane.w + 0.5);
      if (!d.scroll) expect(d.tall, `${pane.w}x${pane.h}`).toBeLessThanOrEqual(pane.h + 0.5);
      expect(d.text).toBeGreaterThanOrEqual(d.scroll ? 8.5 : 9.35);
    }
  });

  it.each(SHAPES.filter(([name]) => !name.includes('third')))("%s: the names are as large as the prototype's, which measured the pane", (_, shape) => {
    for (const pane of PANES) {
      const [mine, theirs] = [drawn(shape, pane), prototypeText(shape, pane)];
      if (theirs === null) { expect(mine, `${pane.w}x${pane.h}`).toBeNull(); continue; }
      // The style sheet knows four sizes to try; between two of them it may take the next cards.
      expect(mine!.text, `${pane.w}x${pane.h}`).toBeGreaterThan(theirs * 0.92);
    }
  });

  it('draws a list in a pane narrower than 640 px, whatever the bracket', () => {
    for (const [, shape] of SHAPES) expect(drawn(shape, { w: 639, h: 2000 })).toBeNull();
  });

  it.each(SHAPES)('%s: whenever cards are chosen the boxes stand as a tree', (_, shape) => {
    const rules = fitCss(shape, 'bk-x').split('\n').map((css) => ({ css, from: /min-width:(\d+)px\) and \(min-height:(\d+)px/.exec(css)!.slice(1).map(Number) }));
    for (let w = 640; w <= 1660; w += 5) for (const h of [480, 700, 860, 1200]) {
      const used = rules.filter((r) => r.from[0] <= w && r.from[1] <= h).map((r) => r.css).join();
      expect([used.includes('--c-card'), used.includes('--tree:1')], `${w}x${h}`).toEqual(Array(2).fill(drawn(shape, { w, h }) !== null));
    }
  });

  it('writes one style rule for each choice and leaves out those nobody sees', () => {
    const css = fitCss(SHAPES[3][1], 'bk-x');
    const rules = css.split('\n');
    expect(rules.length).toBeLessThanOrEqual(fitRules(SHAPES[3][1]).length + 1);
    for (const rule of rules) expect(rule).toMatch(/^@container bracket \(min-width:\d+px\) and \(min-height:\d+px\)\{\.bk-x,\.bk-x>\.bk-tree\{--.*\}\}$/);
    // Every pane still gets the choice the whole list gives.
    for (const pane of PANES) {
      const from = (r: string) => /min-width:(\d+)px\) and \(min-height:(\d+)px/.exec(r)!.slice(1).map(Number);
      const last = rules.slice(1).filter((r) => from(r)[0] <= pane.w && from(r)[1] <= pane.h).pop();
      const d = drawn(SHAPES[3][1], pane);
      expect(last === undefined).toBe(d === null);
      if (d) expect(last).toContain(`--c-card:${CARDS[d.cards].card};--c-gap:${CARDS[d.cards].gap};--c-head:${CARDS[d.cards].head};`);
    }
  });
});
