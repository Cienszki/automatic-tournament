'use client';

// Folder tabs: the one in-page selector of Klasyka (WP-76; one family for Terminarz, Tabela and
// Statystyki since WP-80). It began as v10's side navigation 12 "Zakładki", laid flat: a line runs
// across the page, the tabs stand on it, outlined and a little darker than the page, and the current
// tab is open at the bottom, so it runs straight into the page, with an accent edge on top. The line and
// every outline are one SVG path, laid on whole device pixels, so nothing can gap or overlap at any zoom.
//
// One row that scrolls sideways when the tabs do not fit: soft edges where there is more to see (never
// on a side that has nothing hidden, so no label is ever cut), the wheel scrolls it, and the current
// tab is brought into view only when it is not in view already, so a click never moves the tab under
// the pointer. Tabs may be grouped (Swiss rounds, then the playoffs): a new group starts after a small
// gap with a hairline. There are no group captions: every label says what it is ("Runda 2", "Finały
// LAN", "wt 14 paź"), so no selector has a row of its own that others lack.
// `level` 2 is the second row of Statystyki (a category's pages): the same tabs, a size smaller.

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { PlaceLink } from '../../_shared/nav';
import { pathOf, type Place } from '../../_shared/places';
import './selectors.css';

export interface FolderTab {
  key: string;
  to: Place;
  label: React.ReactNode;
  title?: string;
  current: boolean;
  /** Tabs with the same group stand together; a new group starts after a gap. */
  group?: string;
  /** A small dot after the label (a live match). */
  dot?: boolean;
}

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

/**
 * The drawing of the tabs: the page's line, running up and over the current tab, and the outlines of the
 * others, as one path; and the accent edge of the current tab. Measured on screen, rounded to device
 * pixels, and drawn in the row's own units.
 */
function Lines({ row, tabs }: { row: React.RefObject<HTMLDivElement | null>; tabs: readonly FolderTab[] }) {
  const [draw, setDraw] = useState<{ line: string; edge: string; width: number } | null>(null);
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      if (!box.width) return;
      const dpr = window.devicePixelRatio || 1;
      const k = (box.width / el.offsetWidth) * dpr; // device pixels in one unit of the row
      const css = getComputedStyle(el);
      const r = (parseFloat(css.getPropertyValue('--ft-r')) || 10) * k;
      const thick = (parseFloat(css.getPropertyValue('--ft-edge')) || 3) * k;
      const w = Math.max(1, Math.round(k * 0.9));
      const x = (at: number) => Math.round(at * dpr) - box.left * dpr;
      // The strip clips the row: the line stands on the last device pixel that is wholly inside both.
      const foot = Math.min(box.bottom, el.parentElement!.getBoundingClientRect().bottom);
      const base = Math.floor(foot * dpr + 0.01) - box.top * dpr - w / 2;
      const f = (...n: number[]) => n.map((v) => +(v / k).toFixed(3)).join(' ');
      let line = `M${f(0, base)}`;
      let others = '';
      let edge = '';
      for (const tab of el.querySelectorAll<HTMLElement>('.v9-ftab')) {
        const t = tab.getBoundingClientRect();
        const l = x(t.left) + w / 2;
        const e = x(t.right) - w / 2;
        const top = base - Math.round(t.height * dpr) + w;
        const over = `V${f(top + r)}A${f(r, r)} 0 0 1 ${f(l + r, top)}H${f(e - r)}A${f(r, r)} 0 0 1 ${f(e, top + r)}V${f(base)}`;
        if (tab.getAttribute('aria-current') !== 'page') { others += `M${f(l, base)}${over}`; continue; }
        line += `H${f(l)}${over}`;
        const [a, b, y] = [l - w / 2, e + w / 2, top - w / 2];
        edge = `M${f(a, y + r)}A${f(r, r)} 0 0 1 ${f(a + r, y)}H${f(b - r)}A${f(r, r)} 0 0 1 ${f(b, y + r)}V${f(y + r + thick)}A${f(r, r)} 0 0 0 ${f(b - r, y + thick)}H${f(a + r)}A${f(r, r)} 0 0 0 ${f(a, y + r + thick)}Z`;
      }
      const next = { line: `${line}H${f(box.width * dpr)}${others}`, edge, width: w / k };
      setDraw((d) => (d && d.line === next.line && d.edge === next.edge && d.width === next.width ? d : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.querySelectorAll('.v9-ftab').forEach((t) => ro.observe(t));
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, [row, tabs]);
  if (!draw) return null;
  return (
    <svg aria-hidden className="v9-ftabs-lines">
      <path d={draw.line} fill="none" stroke="var(--ft-line)" strokeWidth={draw.width} />
      <path d={draw.edge} fill="var(--accent)" />
    </svg>
  );
}

export function FolderTabs({ tabs, label, level = 1, className }: {
  tabs: FolderTab[]; label: string; level?: 1 | 2; className?: string;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const current = tabs.find((x) => x.current);
  const update = useEdges(strip);
  useInView(strip, current ? pathOf(current.to) : '', update);
  return (
    <nav aria-label={label} className={cn('v9-ftabs', className)} data-level={level}>
      <div ref={strip} className="v9-ftabs-strip nav-noscroll">
        <div ref={row} className="v9-ftabs-row">
          <Lines row={row} tabs={tabs} />
          {tabs.map((x, i) => (
            <React.Fragment key={x.key}>
              {i > 0 && x.group && x.group !== tabs[i - 1].group && <span aria-hidden className="v9-ftab-gap" />}
              <PlaceLink to={x.to} replace title={x.title} aria-current={x.current ? 'page' : undefined} className="v9-ftab">
                {x.label}
                {x.dot && <span aria-hidden className="nav-live-dot w-1.5 h-1.5 rounded-full shrink-0" style={{ background: 'var(--live)' }} />}
              </PlaceLink>
            </React.Fragment>
          ))}
        </div>
      </div>
    </nav>
  );
}
