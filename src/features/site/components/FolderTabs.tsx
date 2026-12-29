'use client';

// The folder tabs (NAVIGATION.md section 2), ported from the prototype's `v9-klasyka/FolderTabs.tsx`
// and `Selectors.tsx`: the one in-page selector of Terminarz, Tabela and Statystyki, drawn by the
// frame at one fixed place, the top left of the page column, so moving between those pages and their
// tabs moves them by 0 px. A section's layout says which tabs it has (`<PageColumn tabs={…}>`); the
// frame marks the current one from the address.
//
// One row that scrolls sideways when the tabs do not fit, with soft edges only on a side that has
// more to see, the wheel scrolling it, and the current tab brought into view only when it is out of
// view. A new group (the playoffs after the rounds, a new month) starts after a gap with a hairline.
// No captions. Level 2 is Statystyki's second row, a size smaller.

import Link from 'next/link';
import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { pathOf, samePlace, type Place } from '../domain/places';
import { isBuilt } from '../domain/redirects';
import { useFrame, type TabRow } from './frame-context';

/** The width of a soft edge (px): a tab under it counts as out of view. */
const FADE = 36;

/** Marks the sides that have more to see (`data-more-start`, `data-more-end`), for the soft edges. */
function useEdges(strip: React.RefObject<HTMLDivElement | null>) {
  const update = useCallback(() => {
    const el = strip.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    el.toggleAttribute('data-more-start', el.scrollLeft > 1);
    el.toggleAttribute('data-more-end', max - el.scrollLeft > 1);
  }, [strip]);
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    el.addEventListener('scroll', update, { passive: true });
    // A mouse wheel scrolls the row sideways while it has somewhere to go.
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || el.scrollWidth <= el.clientWidth) return;
      const max = el.scrollWidth - el.clientWidth;
      if ((e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => { ro.disconnect(); el.removeEventListener('scroll', update); el.removeEventListener('wheel', wheel); };
  }, [strip, update]);
  return update;
}

/** Brings the current tab into view when it is not (the first time without motion). */
function useInView(strip: React.RefObject<HTMLDivElement | null>, key: string, update: () => void) {
  const smooth = useRef(false);
  useLayoutEffect(() => {
    const box = strip.current;
    const el = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!box || !el) return;
    // Measured on screen and divided by the large-window zoom, so it holds at every size.
    const b = box.getBoundingClientRect();
    const z = b.width / (box.clientWidth || 1) || 1;
    const e = el.getBoundingClientRect();
    const left = (e.left - b.left) / z;
    const right = (e.right - b.left) / z;
    const fadeStart = box.scrollLeft > 1 ? FADE : 0;
    const fadeEnd = box.scrollWidth - box.clientWidth - box.scrollLeft > 1 ? FADE : 0;
    if (left >= fadeStart && right <= box.clientWidth - fadeEnd) { smooth.current = true; return; }
    const by = left < fadeStart ? left - FADE - 8 : right - box.clientWidth + FADE + 8;
    box.scrollTo({ left: Math.max(0, box.scrollLeft + by), behavior: smooth.current ? 'smooth' : 'auto' });
    smooth.current = true;
    update();
  }, [strip, key, update]);
}

/** The current tab of a row: the one at the address, else the one whose address the address starts with. */
export function currentTab(row: TabRow, here: Place): string | null {
  const exact = row.tabs.find((x) => samePlace(x.place, here));
  if (exact) return exact.key;
  const path = pathOf(here);
  const under = row.tabs.filter((x) => { const p = pathOf(x.place); return p && path.startsWith(`${p}/`); });
  return under.sort((a, b) => pathOf(b.place).length - pathOf(a.place).length)[0]?.key ?? null;
}

function FolderTabRow({ row, level, at }: { row: TabRow; level: 1 | 2; at: Place | undefined }) {
  const { here, href } = useFrame();
  const strip = useRef<HTMLDivElement>(null);
  const current = currentTab(row, at ?? here);
  const update = useEdges(strip);
  useInView(strip, current ?? '', update);
  return (
    <nav aria-label={row.label} className="site-ftabs" data-level={level}>
      <div ref={strip} className="site-ftabs-strip">
        <div className="site-ftabs-row">
          {row.tabs.map((x, i) => (
            <React.Fragment key={x.key}>
              {i > 0 && x.group && x.group !== row.tabs[i - 1].group && <span aria-hidden className="site-ftab-gap" />}
              <Link href={href(x.place)} prefetch={isBuilt(x.place) ? undefined : false} aria-current={x.key === current ? 'page' : undefined}
                className="site-ftab" data-tab={x.key}>
                {x.label}
                {x.dot && <span aria-hidden className="site-live-dot" />}
              </Link>
            </React.Fragment>
          ))}
        </div>
      </div>
    </nav>
  );
}

/**
 * The band of folder tabs: one row, or two on Statystyki. Tells the frame its rows for ← and →. `at`: the
 * place shown when the address names something else (the step under a match opened from a link).
 */
export function FolderTabs({ rows, at }: { rows: TabRow[]; at?: Place }) {
  const { setTabs } = useFrame();
  useEffect(() => { setTabs(rows); return () => setTabs(null); }, [rows, setTabs]);
  return (
    <div className="site-band" data-rows={rows.length}>
      <div className="site-band-in">
        {rows.map((row, i) => <FolderTabRow key={i} row={row} level={i === 0 ? 1 : 2} at={at} />)}
      </div>
    </div>
  );
}
