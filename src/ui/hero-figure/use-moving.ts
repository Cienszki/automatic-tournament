// Which figures move: the page's main hero by itself (of two both; of more only the first), any other
// only while the pointer is on the card it stands in.

import { useEffect, useState, type RefObject } from 'react';
import { canPlayFilms } from './films';

const listeners = new Set<() => void>();
const mains: object[] = [];
const isChosen = (me: object) => { const i = mains.indexOf(me); return i === 0 || (i === 1 && mains.length === 2); };
const changed = () => listeners.forEach((listen) => listen());

/** A link with more figures than this is a crowd: the pointer moves only the hero right under it. */
const CROWD = 2;

export function useMoving(host: RefObject<HTMLElement | null>, main: boolean, film: string | null): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = host.current;
    if (!el || !film || !canPlayFilms()) return;
    const me = {};
    let seen = false;
    let hover = false;
    const decide = () => setOn(seen && (hover || (main && isChosen(me))));
    listeners.add(decide);
    changed();
    const watcher = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      // A hero of the page's other form (hidden on a computer or on a phone) never takes a turn.
      if (seen && main && !mains.includes(me)) { mains.push(me); changed(); }
      decide();
    }, { threshold: 0.3 });
    watcher.observe(el);
    const card = el.closest<HTMLElement>('a, button');
    const over = card && card.querySelectorAll('.hf').length <= CROWD ? card : el.parentElement;
    const enter = () => { hover = true; decide(); };
    const leave = () => { hover = false; decide(); };
    over?.addEventListener('pointerenter', enter);
    over?.addEventListener('pointerleave', leave);
    return () => {
      if (mains.includes(me)) mains.splice(mains.indexOf(me), 1);
      listeners.delete(decide);
      changed();
      watcher.disconnect();
      over?.removeEventListener('pointerenter', enter);
      over?.removeEventListener('pointerleave', leave);
    };
  }, [host, main, film]);
  return on;
}
