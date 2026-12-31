'use client';

// A part of Start that opens its place wherever it is clicked. What has a door of its own inside (a match, a
// button) carries `sb-door` (or is a match row) and stands above that link. Under the mouse two
// corners of a frame close in on the part (area.css).

import React from 'react';
import { cn } from '@/lib/utils';
import { PlaceLink } from '../../../_shared/nav';
import type { Place } from '../../../_shared/places';
import './area.css';

export function Area({ to, label, children, className, style }: { to: Place; label: string; children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <section className={cn('sb-area', className)} style={style} aria-label={label}>
      <PlaceLink to={to} className="sb-area-link" aria-label={label} />
      <div className="sb-area-in">{children}</div>
    </section>
  );
}
