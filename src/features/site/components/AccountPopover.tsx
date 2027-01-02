'use client';

// What opens beside the rail's account item. Loaded when the visitor points at the item (WP-11): the
// popover and its placing are 17 kB that most page views never need. The item itself stays the rail's
// button (Account.tsx), so this does for it what Radix's own trigger does: a click on it closes what it
// opened, and it has the focus again after Escape.

import { Anchor } from '@radix-ui/react-popover';
import { useRef, useState, type RefObject } from 'react';
import { Popover, PopoverContent } from '@/components/ui/popover';
import { AccountContent } from './AccountMenus';
import { useFrame } from './frame-context';

interface Props { button: RefObject<HTMLButtonElement | null>; id: string; open: boolean; onOpen: (open: boolean) => void }

export function AccountPopover({ button, id, open, onOpen }: Props) {
  const { data } = useFrame();
  const [view, setView] = useState<'menu' | 'inbox'>('menu');
  const clickedAway = useRef(false);
  const change = (next: boolean) => { onOpen(next); if (!next) setView('menu'); };
  return (
    <Popover open={open} onOpenChange={change}>
      <Anchor virtualRef={button as RefObject<HTMLButtonElement>} />
      <PopoverContent id={id} side="right" align="end" sideOffset={10} data-light={data.light ? '' : undefined}
        onInteractOutside={(e) => {
          // The item's own click closes it; closing it here too would open it again.
          if (button.current?.contains(e.target as Node)) e.preventDefault();
          else clickedAway.current = true;
        }}
        onCloseAutoFocus={(e) => { e.preventDefault(); if (!clickedAway.current) button.current?.focus(); clickedAway.current = false; }}
        className={`site-pop ${view === 'inbox' ? 'w-[400px]' : 'w-[300px]'} max-w-[calc(100vw-16px)] p-0 overflow-hidden`}>
        <AccountContent close={() => change(false)} onView={setView} />
      </PopoverContent>
    </Popover>
  );
}
