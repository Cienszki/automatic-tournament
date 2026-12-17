'use client';

// Side navigation 13, "Rozwijana 2": variant 10 corrected to the owner's rules (WP-74). A rail of
// icons that opens the moment the pointer is on it: the words appear to the right of icons that stay
// exactly where they were, over a soft fade of the page's own colour (no panel, no edge). The pin
// keeps it open.

import { Pin, PinOff } from 'lucide-react';
import React, { useState } from 'react';
import { defineSide, Rail, useRailOpen, type NavigationModel } from '../kit';

function Expand2Side({ model }: { model: NavigationModel }) {
  const { open, handlers } = useRailOpen();
  const [pinned, setPinned] = useState(false);
  const pin = (
    <button type="button" onClick={() => setPinned((x) => !x)} aria-pressed={pinned} title={pinned ? 'Odepnij' : 'Przypnij otwartą'} aria-label={pinned ? 'Odepnij' : 'Przypnij otwartą'}
      className="v10r-pin v10-icon" style={pinned ? { color: 'var(--accent)' } : undefined}>
      {pinned ? <PinOff className="w-4 h-4" aria-hidden /> : <Pin className="w-4 h-4" aria-hidden />}
    </button>
  );
  return <Rail model={model} open={open || pinned} className="v10r-fade" pin={pin} {...handlers} />;
}

export default defineSide({ name: 'Rozwijana 2', width: 64, folded: 64, selectors: true, Component: Expand2Side });
