'use client';

// A place's icon in the rail (rail.tsx), with its dot when something waits there.

import React from 'react';
import { cn } from '@/lib/utils';
import type { NavEntry } from '../v9-klasyka';
import { Dot } from '../v9-klasyka/Header';

export function PlaceIcon({ entry, size = 19, className }: { entry: NavEntry; size?: number; className?: string }) {
  return (
    <span className={cn('relative shrink-0 inline-grid place-items-center', className)}>
      <entry.Icon style={{ width: size, height: size }} aria-hidden />
      {entry.dot && <Dot className="absolute -top-1 -right-1.5" />}
    </span>
  );
}
