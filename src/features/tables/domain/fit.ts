// How large a bracket may be drawn, as a style sheet: the tree is one page for every window, so the
// server cannot know the room it will have, and a script that measured it would move the page. The
// server writes for each bracket at which size of its pane which cards are used; the browser only
// picks. The largest cards that stay readable win; when none does, the tree keeps a readable size
// and its pane scrolls; in a pane too narrow for that, the rounds stand one under another. Pure.

import type { BracketShape } from '@/features/formats';

/** A card's measures in the drawing's own units. Without a head (`head` 0) the date stands where the score will be. */
interface Cards { card: number; gap: number; head: number; row: number; space: number; font: number }
export const CARDS: readonly Cards[] = [
  { card: 272, gap: 84, head: 26, row: 42, space: 24, font: 14 },
  { card: 252, gap: 56, head: 23, row: 35, space: 18, font: 13 },
  { card: 228, gap: 44, head: 20, row: 29, space: 12, font: 12 },
  { card: 190, gap: 30, head: 19, row: 27, space: 9, font: 12 },
  { card: 210, gap: 36, head: 0, row: 27, space: 10, font: 12 },
  { card: 190, gap: 30, head: 0, row: 23, space: 6, font: 11.5 },
];
/** The names over the columns, a band's name, and the room between the two bands. */
export const ROOM = { title: 34, band: 26, between: 26, foot: 8 } as const;
/** The space between the bands, with the lower band's own names: what `drop` measures (`PlacedMatch`). */
export const JUMP = ROOM.between + ROOM.band + ROOM.title;

const LIST_UNDER = 640;
/** The sizes of a name, smallest first: a larger one is taken as soon as its cards fit. */
const READABLE = [9.4, 10, 10.8, 11.6, 12.4] as const;
/** The cards of a tree that scrolls: with a head when the pane is wide enough for them. */
const SCROLL = { wide: 2, narrow: 4, wideFrom: 0.86, smallest: 8.6, zoom: 1.1 } as const;

export const cardHeight = (c: Cards) => c.head + 2 * c.row + 3;
/** Where the first slot starts: under the names. */
export const firstRow = (shape: Pick<BracketShape, 'bands'>) => ROOM.title + (shape.bands ? ROOM.band : 0);
/** Under the final: the third match's name and a foot (`--under` in bracket.css). */
const THIRD = 60;
export const slotsOf = (shape: Pick<BracketShape, 'upper' | 'lower'>) => Math.max(1, shape.upper + shape.lower);
/** What the drawing's height takes beside its slots. */
export const fixedHeight = (shape: Pick<BracketShape, 'bands'>) => ROOM.title + (shape.bands ? ROOM.band + JUMP : 0) + ROOM.foot;
const width = (shape: BracketShape, c: Cards) => shape.cols * c.card + (shape.cols - 1) * c.gap;
/** A match for third place stands one card and its name under the final. */
function height(shape: BracketShape, c: Cards): number {
  const slots = fixedHeight(shape) + slotsOf(shape) * (cardHeight(c) + c.space);
  const third = shape.placed.find((p) => p.section === 'third');
  return third ? Math.max(slots, firstRow(shape) + third.drop * (shape.bands ? JUMP : 0) + third.y * (cardHeight(c) + c.space) + 1.5 * cardHeight(c) + THIRD) : slots;
}

/** The pane from which each drawing is used; a later one wins over an earlier one. */
export interface FitRule { minWidth: number; minHeight: number; cards: number; scroll: boolean }

export function fitRules(shape: BracketShape): FitRule[] {
  const narrow = CARDS[SCROLL.narrow];
  const wide = CARDS[SCROLL.wide];
  const from = (w: number) => Math.ceil(Math.max(LIST_UNDER, w));
  const rules: FitRule[] = [
    { minWidth: from((SCROLL.smallest / narrow.font) * width(shape, narrow)), minHeight: 0, cards: SCROLL.narrow, scroll: true },
    { minWidth: from(SCROLL.wideFrom * width(shape, wide)), minHeight: 0, cards: SCROLL.wide, scroll: true },
  ];
  for (const size of READABLE) {
    for (let i = CARDS.length - 1; i >= 0; i--) {
      const zoom = size / CARDS[i].font;
      rules.push({ minWidth: from(zoom * width(shape, CARDS[i])), minHeight: Math.ceil(zoom * height(shape, CARDS[i])), cards: i, scroll: false });
    }
  }
  return rules;
}

/** A rule nobody sees goes: a later one is used from a pane no larger. */
const pruned = (rules: readonly FitRule[]) => rules.filter((r, i) => !rules.slice(i + 1).some((o) => o.minWidth <= r.minWidth && o.minHeight <= r.minHeight));

/** The tree in place of the list, at any size (bracket.css reads these). */
const TREE = [
  '--tree-rel:relative', '--tree-pos:absolute', '--tree-sec:contents', '--tree-only:block', '--list-only:none', '--tree-card:var(--cw)',
  '--tree-w:calc(var(--cols)*var(--cw) + (var(--cols) - 1)*var(--g))', '--tree-h:var(--tall)', '--tree:1',
].join(';');

/** What a rule sets: the measures of its cards, and how large one of their units may be. */
function declarations(shape: BracketShape, { cards, scroll }: FitRule): string {
  const c = CARDS[cards];
  const measures = { card: c.card, gap: c.gap, head: c.head, row: c.row, space: c.space, font: c.font, w: width(shape, c) };
  return [
    ...Object.entries(measures).map(([k, v]) => `--c-${k}:${v}`),
    ...(scroll ? [`--z-max:${SCROLL.zoom}px`, '--z-tall:100px', '--fill:0', '--tree-over:auto', '--margin:0px'] : ['--z-max:var(--z-top)', `--z-tall:calc(100cqh/${height(shape, c)})`, '--fill:1', '--tree-over:clip']),
    `--when-d:${c.head ? 'none' : 'block'}`, `--slash-d:${c.head ? 'inline' : 'none'}`, `--cand-gap:${c.head ? 5 : 3}`,
  ].join(';');
}

/** The style sheet of one bracket: `.${name}` is the drawing, inside a pane that is a size container. */
export function fitCss(shape: BracketShape, name: string): string {
  const rules = fitRules(shape);
  // On the tree as well, where the measures it names (`--cw`) are known.
  const at = (width: number, tall: number, css: string) => `@container bracket (min-width:${width}px) and (min-height:${tall}px){.${name},.${name}>.bk-tree{${css}}}`;
  const first = rules[0].minWidth;
  // Where cards fit a pane narrower than one that scrolls, their rule turns the list into the tree itself.
  return [at(first, 0, TREE), ...pruned(rules).map((r) => at(r.minWidth, r.minHeight, `${r.minWidth < first ? `${TREE};` : ''}${declarations(shape, r)}`))].join('\n');
}
