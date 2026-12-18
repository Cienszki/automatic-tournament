'use client';

// Folder tabs (WP-76): the in-page selector the owner liked in v10's side navigation 12 "Zakładki",
// laid flat. A row of tabs stands on a panel; the current tab has the panel's colour, rounded top
// corners and a small inverse curve where it meets the panel, so tab and panel read as one sheet,
// like the tab of a physical folder. The other tabs sit a little lower and darker, behind it.
//   Folder      the tabs and the panel under them
//   FolderTabs  the tabs alone, for a page that draws its own panel (class `v9-fpanel`)
// `rows`: tabs split into that many rows; the row holding the current tab comes last, next to the
// panel, as a stack of index cards brings the chosen row to the front. Tabs may be grouped
// (Swiss rounds, then the playoffs): a group starts with a small gap and its name above.

import React, { useRef } from 'react';
import { cn } from '@/lib/utils';
import { PlaceLink } from '../../_shared/nav';
import { pathOf, type Place } from '../../_shared/places';
import { useCentered } from './Rows';
import './selectors.css';

export interface FolderTab {
  key: string;
  to: Place;
  label: React.ReactNode;
  title?: string;
  current: boolean;
  /** Tabs with the same group stand together; the first of a group carries its name. */
  group?: string;
  /** A small dot after the label (a live match). */
  dot?: boolean;
}

/** The tabs split into `rows` rows, the row with the current tab last. */
function rowsOf(tabs: FolderTab[], rows: number): FolderTab[][] {
  if (rows <= 1) return [tabs];
  const per = Math.ceil(tabs.length / rows);
  const out = Array.from({ length: rows }, (_, i) => tabs.slice(i * per, (i + 1) * per)).filter((r) => r.length);
  const at = out.findIndex((r) => r.some((x) => x.current));
  if (at >= 0 && at !== out.length - 1) out.push(out.splice(at, 1)[0]);
  return out;
}

export function FolderTabs({ tabs, rows = 1, label, scroll = false, fill = false, className, tabClassName }: {
  tabs: FolderTab[]; rows?: number; label: string;
  /** One row that scrolls sideways, the current tab kept in view. */
  scroll?: boolean;
  /** Each row's tabs share its width. */
  fill?: boolean;
  className?: string; tabClassName?: string;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const current = tabs.find((x) => x.current);
  useCentered(strip, current ? pathOf(current.to) : '');
  const grouped = tabs.some((x) => x.group);
  const lines = rowsOf(tabs, scroll ? 1 : rows);
  return (
    <nav aria-label={label} className={cn('v9-ftabs', className)}>
      {lines.map((line, r) => (
        <div key={r} ref={r === lines.length - 1 ? strip : undefined} data-back={r < lines.length - 1 ? '' : undefined} data-grouped={grouped ? '' : undefined}
          className={cn('v9-ftabs-row', scroll && 'overflow-x-auto nav-noscroll', fill && 'v9-ftabs-fill')}
          style={r < lines.length - 1 ? { ['--ft-row' as string]: lines.length - 1 - r } : undefined}>
          {line.map((x, i) => {
            const first = grouped && x.group && x.group !== line[i - 1]?.group;
            return (
              <React.Fragment key={x.key}>
                {first && i > 0 && <span aria-hidden className="v9-ftab-gap" />}
                <PlaceLink to={x.to} replace title={x.title} aria-current={x.current ? 'page' : undefined} className={cn('v9-ftab', tabClassName)}>
                  {first && <span aria-hidden className="v9-ftab-group">{x.group}</span>}
                  {x.label}
                  {x.dot && <span aria-hidden className="nav-live-dot w-1.5 h-1.5 rounded-full shrink-0" style={{ background: 'var(--live)' }} />}
                </PlaceLink>
              </React.Fragment>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/** The tabs and the panel they join; `panel` styles the panel (its padding, its height). */
export function Folder({ children, className, panelClassName, panelStyle, ...tabs }: React.ComponentProps<typeof FolderTabs> & {
  children: React.ReactNode; panelClassName?: string; panelStyle?: React.CSSProperties;
}) {
  return (
    <div className={cn('v9-folder', className)}>
      <FolderTabs {...tabs} />
      <div className={cn('v9-fpanel', panelClassName)} style={panelStyle}>{children}</div>
    </div>
  );
}
