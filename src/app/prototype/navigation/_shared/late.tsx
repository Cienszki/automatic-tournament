'use client';

// A page's code that loads by itself. Once it is here it is drawn in the same frame, so a page change's
// mist has a page to draw (next/dynamic always shows an empty one first). When it arrives late, it comes
// out of a mist of its own.

import React, { useEffect, useState } from 'react';

interface Loaded { ready: () => boolean; load: () => Promise<unknown> }
const all = new Set<Loaded>();

export function late<P extends object = object>(load: () => Promise<React.ComponentType<P>>, className = 'h-full'): React.ComponentType<P> {
  const one: { View: React.ComponentType<P> | null; load: () => Promise<unknown> } = { View: null, load: () => load().then((View) => { one.View = View; }) };
  all.add({ ready: () => !!one.View, load: one.load });
  return function Late(props: P) {
    const [, redraw] = useState(0);
    // Whether the page was here when this place was first drawn.
    const [here] = useState(() => !!one.View);
    useEffect(() => {
      if (one.View) return;
      let on = true;
      one.load().then(() => { if (on) redraw(1); }).catch(() => {});
      return () => { on = false; };
    }, []);
    if (!one.View) return <div className={className} />;
    return here ? <one.View {...props} /> : <div className="v9-late"><one.View {...props} /></div>;
  };
}

/** Fetches the code of the pages a visitor may open next, one after another, once the first page is quiet. */
export function useWarmPages(ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    let on = true;
    const timer = window.setTimeout(async () => { for (const x of all) { if (!on) return; if (!x.ready()) await x.load().catch(() => {}); } }, 1500);
    return () => { on = false; window.clearTimeout(timer); };
  }, [ready]);
}
