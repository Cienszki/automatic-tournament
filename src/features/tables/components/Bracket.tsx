// A bracket of any size in the look the owner approved (`drabinka-playoffy`): cut-corner boxes, the
// rounds left to right and named over their columns, the final in the accent's light with a cup over
// it until the champion's crest takes its place. One page for every window: the server writes how the
// drawing is to be sized (domain/fit.ts) and the browser picks, so nothing is measured and nothing
// moves after the first paint. In a pane too narrow for a tree the same boxes stand round by round,
// one under another.

import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { bracketShape, columnName, isFinalRound, type BracketShape, type PlacedMatch, type Qualifier, type RoundTranslator } from '@/features/formats';
import type { ScheduleView, SeasonMatch } from '@/features/schedule';
import { headingIsNarrow } from '@/features/schedule/view';
import { nearMatches, nextSlots } from '../domain/bracket';
import { CARDS, firstRow, fitCss, fixedHeight, JUMP, slotsOf } from '../domain/fit';
import { BracketMatch, type BracketContext } from './BracketMatch';
import { Lit } from './Lit';
import { Summit } from './Summit';
import './bracket.css';

/** With more columns the boxes are narrow, and their names stand in the text font. */
const HEADING_COLS = 6;

interface Section { title: string; final: boolean; list: PlacedMatch[] }

/** The rounds as they follow one another on a phone: by column, the upper bracket's before the lower's. */
function sections(shape: BracketShape, byId: ReadonlyMap<string, SeasonMatch>, r: RoundTranslator, t: ReturnType<typeof useTranslations>): Section[] {
  const lower = (p: PlacedMatch) => (p.section === 'lower' ? 1 : 0);
  const out = new Map<string, Section>();
  for (const p of [...shape.placed].sort((a, b) => a.col - b.col || lower(a) - lower(b) || a.y - b.y)) {
    const round = byId.get(p.id)!.bracket;
    const name = round ? columnName(r, round) : '';
    const title = shape.bands && (p.section === 'upper' || p.section === 'lower') ? `${t(`bracket.${p.section}`)} · ${name}` : name;
    const key = `${p.section} ${round?.n} ${title}`;
    const found = out.get(key) ?? { title, final: p.section === 'final', list: [] };
    found.list.push(p);
    out.set(key, found);
  }
  return [...out.values()];
}

/** The line from a match to the one its winner plays next: out of the box, up or down between the columns, into the next box. */
function Line({ from, to, m }: { from: PlacedMatch; to: PlacedMatch; m: SeasonMatch }) {
  const rise = Math.sign(to.y - from.y || to.drop - from.drop);
  const top = rise < 0 ? to : from;
  const bottom = rise < 0 ? from : to;
  return (
    <span aria-hidden className="bk-line" data-from={from.id} data-to={to.id} data-won={m.winnerId ?? undefined} data-state={m.status} data-way={rise < 0 ? 'up' : rise > 0 ? 'down' : undefined}
      style={{ '--x': from.col, '--x2': to.col, '--y': top.y, '--d': top.drop, '--y2': bottom.y, '--d2': bottom.drop } as CSSProperties} />
  );
}

export function Bracket({ view, matches, champion: winner, qualifier, name = 'bk-main' }: { view: ScheduleView; matches: readonly SeasonMatch[]; champion: string | null; qualifier?: Qualifier | null; name?: string }) {
  const t = useTranslations('tables');
  const r = useTranslations('rounds');
  const shape = bracketShape(matches);
  const byId = new Map(matches.map((m) => [m.id, m]));
  const placed = new Map(shape.placed.map((p) => [p.id, p]));
  const context: BracketContext = { view, byId, qualifier, box: { theme: view.theme, locale: view.season.locale, heading: shape.cols <= HEADING_COLS && headingIsNarrow(view.theme) } };
  const final = shape.placed.find((p) => p.section === 'final');
  const champion = view.season.teams.get(winner ?? '') ?? null;
  const third = shape.placed.some((p) => p.section === 'third');
  const at = (p: Pick<PlacedMatch, 'col' | 'y' | 'drop'>) => ({ '--x': p.col, '--y': p.y, '--d': p.drop }) as CSSProperties;
  const drawing = {
    '--cols': shape.cols, '--spaces': Math.max(1, shape.cols - 1), '--slots': slotsOf(shape), '--fixed': fixedHeight(shape), '--upper': shape.upper,
    '--first': firstRow(shape), '--jump': shape.bands ? JUMP : 0,
    ...Object.fromEntries(Object.entries(CARDS[0]).map(([k, v]) => [`--l-${k}`, v])),
  } as CSSProperties;
  return (
    <div className="bk-pane">
      <style>{fitCss(shape, name)}</style>
      <Lit scope={name} className="bk" style={drawing} near={Object.fromEntries(nearMatches(matches))} next={Object.fromEntries(nextSlots(matches))}>
        <div className="bk-tree" data-third={third ? '' : undefined} style={final ? at(final) : undefined}>
          {final && <span aria-hidden className="bk-glow" data-won={champion ? '' : undefined} style={at(final)} />}
          {shape.links.map(({ from, to }) => <Line key={from} from={placed.get(from)!} to={placed.get(to)!} m={byId.get(from)!} />)}
          {shape.bands && (['upper', 'lower'] as const).map((band) => <div key={band} aria-hidden className="bk-band font-logik-extended-bold" data-band={band}>{t(`bracket.${band}`)}</div>)}
          {shape.headings.map((h) => {
            const round = byId.get(h.matchId)?.bracket;
            return round && <div key={`${h.band} ${h.col}`} aria-hidden className="bk-head" data-band={h.band} data-final={isFinalRound(round) ? '' : undefined} style={{ '--x': h.col } as CSSProperties}><span className="font-logik">{columnName(r, round)}</span></div>;
          })}
          {sections(shape, byId, r, t).map((s) => (
            <section key={`${s.title} ${s.list[0].id}`} className="bk-round">
              <h2 className="bk-name font-logik" data-final={s.final ? '' : undefined}>{s.title}</h2>
              {s.final && final && <div className="bk-summit" style={at(final)}><Summit team={champion} /></div>}
              <div className="bk-list">
                {s.list.map((p) => (
                  <div key={p.id} className="bk-at" data-section={p.section} data-bye={byId.get(p.id)!.status === 'bye' ? '' : undefined} style={at(p)}>
                    {p.section === 'third' && <span aria-hidden className="bk-third">{s.title}</span>}
                    <BracketMatch {...context} m={byId.get(p.id)!} final={p.section === 'final'} />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </Lit>
    </div>
  );
}
