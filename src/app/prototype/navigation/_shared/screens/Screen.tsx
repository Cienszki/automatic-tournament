'use client';

// What every screen is made of: a pane, the heading (unless the design has its own) and a body.

import React from 'react';
import { cn } from '@/lib/utils';
import { Pane, ScreenTitle } from '../pieces/basics';

export interface ScreenProps {
  /** False when the design shows the name itself. */
  title?: boolean;
  /** `compact`: smaller heading and tighter spacing, for narrow panes. */
  density?: 'normal' | 'compact';
}

interface Props extends ScreenProps {
  heading?: string | null;
  /** Beside or under the heading: a switch, a subtitle. */
  under?: React.ReactNode;
  /** The body scrolls inside the pane. False for screens that fit themselves to their height. */
  scroll?: boolean;
  /** Fits itself to its pane, so a very wide pane does not enlarge it. */
  fit?: boolean;
  /** Keeps the site's side gutter. */
  gutter?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Screen({ title = true, density = 'normal', heading, under, scroll = true, gutter = true, fit = !scroll, className, children }: Props) {
  const compact = density === 'compact';
  return (
    <Pane className="flex flex-col">
      <div className={cn('flex-1 min-h-0 flex flex-col nav-in', fit && 'pane-fit')} style={{ color: 'var(--ink)' }}>
        {(title && heading) || under ? (
          <header className={cn('shrink-0 site-gutter', compact ? 'pt-3 pb-2' : 'pt-5 pb-3')}>
            {title && heading && <ScreenTitle small={compact}>{heading}</ScreenTitle>}
            {under}
          </header>
        ) : null}
        <div className={cn('flex-1 min-h-0 min-w-0', scroll && 'overflow-y-auto overflow-x-hidden nav-scroll', gutter && 'site-gutter', compact ? 'pb-4' : 'pb-8', className)}>{children}</div>
      </div>
    </Pane>
  );
}

/** Two or three views of one thing, as plain text links on a hairline; the current one is marked. */
export function Views<T extends string>({ views, current, render, className }: { views: readonly { id: T; label: string }[]; current: T; render: (id: T, label: string, on: boolean) => React.ReactNode; className?: string }) {
  if (views.length < 2) return null;
  return <nav className={cn('flex flex-wrap justify-center gap-x-6 gap-y-1 mt-2', className)}>{views.map((v) => <React.Fragment key={v.id}>{render(v.id, v.label, v.id === current)}</React.Fragment>)}</nav>;
}
export const viewClass = (on: boolean): string => cn('inline-flex items-center min-h-[44px] py-1 text-sm uppercase tracking-wider border-b-2 transition-colors', on ? 'font-bold' : 'border-transparent opacity-70 hover:opacity-100');
export const viewStyle = (on: boolean): React.CSSProperties => (on ? { borderColor: 'var(--accent)', color: 'var(--ink-heading)' } : { color: 'var(--ink)' });
