'use client';

// A player's row in a game. Where the column has no room for every number (a phone), a tap anywhere
// on the row but the player's name opens the rest under it; the style sheet decides where that is.

import { ChevronDown } from 'lucide-react';
import { useState, type MouseEvent, type ReactNode } from 'react';

export function PlayerNumbers({ label, rest, children }: { label: string; rest: { name: string; value: ReactNode }[]; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  // The arrow is the keyboard's way in; its click comes up to the row like any other.
  const toggle = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('a')) setOpen((is) => !is); };
  return (
    <li className="mx-row" data-open={open ? '' : undefined} onClick={toggle}>
      {children}
      <button type="button" aria-expanded={open} aria-label={label} className="mx-row-more"><ChevronDown aria-hidden /></button>
      {open && <span className="mx-rest">{rest.map((x) => <span key={x.name}>{x.name} <b>{x.value}</b></span>)}</span>}
    </li>
  );
}
