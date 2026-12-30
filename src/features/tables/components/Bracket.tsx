// A bracket of any size in the look the owner approved (`drabinka-playoffy`): cut-corner boxes, the
// rounds left to right and named over their columns, the final in the accent's light with a cup over
// it until the champion's crest takes its place. One page for every window: the server writes how the
// drawing is to be sized (domain/fit.ts) and the browser picks, so nothing is measured and nothing
// moves after the first paint. A tree larger than its window scrolls; on a phone the same boxes stand
// one round at a time (Rounds.tsx).

import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { bracketShape, columnName, isFinalRound, type BracketShape, type PlacedMatch, type Qualifier, type RoundTranslator } from '@/features/formats';
import type { ScheduleView, SeasonMatch } from '@/features/schedule';
import { headingIsNarrow } from '@/features/schedule/view';
import { nearMatches, nextSlots } from '../domain/bracket';
import { CARDS, firstRow, fitCss, fixedHeight, JUMP, slotsOf } from '../domain/fit';
import { BracketMatch, type BracketContext } from './BracketMatch';
import { Lit } from './Lit';
import { Rounds, RoundsStart, type RoundPage } from './Rounds';
import { Summit } from './Summit';
import './bracket.css';

/** With more columns the boxes are narrow, and their names stand in the text font. */
const HEADING_COLS = 6;

interface Section { title: string; at: PlacedMatch['section']; col: number; list: PlacedMatch[] }

/** The rounds as they follow one another on a phone: the upper bracket's, the lower's, the final. */
function sections(shape: BracketShape, byId: ReadonlyMap<string, SeasonMatch>, r: RoundTranslator): Section[] {
  const part = (p: PlacedMatch) => (!shape.bands ? 0 : p.section === 'upper' ? 0 : p.section === 'lower' ? 1 : 2);
  const third = (p: PlacedMatch) => (p.section === 'third' ? 1 : 0);
  const out = new Map<string, Section>();
  for (const p of [...shape.placed].sort((a, b) => part(a) - part(b) || a.col - b.col || third(a) - third(b) || a.y - b.y)) {
    const round = byId.get(p.id)!.bracket;
    const title = round ? columnName(r, round) : '';
    const key = `${p.section} ${round?.n} ${title}`;
    const found = out.get(key) ?? { title, at: p.section, col: p.col, list: [] };
    found.list.push(p);
    out.set(key, found);
  }
  return [...out.values()];
}

interface Page extends RoundPage { col: number; list: Section[] }

/** A phone's pages: a round each, the match for third place with the final; and the one that opens. */
function pagesOf(shape: BracketShape, byId: ReadonlyMap<string, SeasonMatch>, list: Section[], t: ReturnType<typeof useTranslations>): { pages: Page[]; start: number } {
  const pages: Page[] = [];
  for (const s of list) {
    const last = pages[pages.length - 1];
    if (s.at === 'third' && last) { last.list.push(s); continue; }
    pages.push({ name: s.title, col: s.col, list: [s], ...(shape.bands ? { part: t(`bracket.short.${s.at === 'upper' || s.at === 'lower' ? s.at : 'final'}`) } : {}) });
  }
  const open = (p: Page) => p.list.some((s) => s.list.some((m) => !['done', 'bye'].includes(byId.get(m.id)!.status)));
  for (const part of new Set(pages.map((p) => p.part))) {
    const of = pages.filter((p) => p.part === part);
    (of.find(open) ?? of[of.length - 1]).now = true;
  }
  const next = pages.filter(open).sort((a, b) => a.col - b.col)[0];
  return { pages, start: next ? pages.indexOf(next) : pages.length - 1 };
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
  const { pages, start } = pagesOf(shape, byId, sections(shape, byId, r), t);
  return (
    <div className="bk-pane">
      <style>{fitCss(shape, name)}</style>
      <Lit scope={name} className="bk site-fade" style={drawing} near={Object.fromEntries(nearMatches(matches))} next={Object.fromEntries(nextSlots(matches))}>
        <Rounds pages={pages.map(({ name: title, part, now }) => ({ name: title, part, now }))} start={start} label={t('rounds')} />
        <div className="bk-tree pg" data-third={third ? '' : undefined} style={final ? at(final) : undefined}>
          {final && <span aria-hidden className="bk-glow" data-won={champion ? '' : undefined} style={at(final)} />}
          {shape.links.map(({ from, to }) => <Line key={from} from={placed.get(from)!} to={placed.get(to)!} m={byId.get(from)!} />)}
          {shape.bands && (['upper', 'lower'] as const).map((band) => <div key={band} aria-hidden className="bk-band font-logik-extended-bold" data-band={band}>{t(`bracket.${band}`)}</div>)}
          {shape.headings.map((h) => {
            const round = byId.get(h.matchId)?.bracket;
            return round && <div key={`${h.band} ${h.col}`} aria-hidden className="bk-head" data-band={h.band} data-final={isFinalRound(round) ? '' : undefined} style={{ '--x': h.col } as CSSProperties}><span className="font-logik">{columnName(r, round)}</span></div>;
          })}
          {pages.map((page) => <div key={page.list[0].list[0].id} className="bk-page pg-page">{page.list.map((s) => (
            <section key={s.title} className="bk-round">
              <h2 className="bk-name font-logik" data-own={s.at === 'third' ? '' : undefined}>{s.title}</h2>
              {s.at === 'final' && final && <div className="bk-summit" data-won={champion ? '' : undefined} style={at(final)}><Summit team={champion} /></div>}
              <div className="bk-list">
                {s.list.map((p) => (
                  <div key={p.id} className="bk-at" data-section={p.section} data-bye={byId.get(p.id)!.status === 'bye' ? '' : undefined} style={at(p)}>
                    {p.section === 'third' && <span aria-hidden className="bk-third">{s.title}</span>}
                    <BracketMatch {...context} m={byId.get(p.id)!} final={p.section === 'final'} />
                  </div>
                ))}
              </div>
            </section>
          ))}</div>)}
        </div>
        <RoundsStart start={start} />
      </Lit>
    </div>
  );
}
