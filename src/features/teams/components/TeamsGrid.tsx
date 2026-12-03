'use client';

// The two client-side parts of the teams page: the card under the pointer tilts towards it, and the
// team named in the address (?team=<id>) is scrolled to and keeps its glow. The cards themselves are
// the server's HTML, the same for every address.

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, type PointerEvent, type ReactNode } from 'react';

const MAX_TILT_DEGREES = 7;

function tilt(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const card = (event.target as Element).closest<HTMLElement>('[data-tilt]');
  if (!card) return;
  const box = card.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - 0.5;
  const y = (event.clientY - box.top) / box.height - 0.5;
  card.style.setProperty('--tilt-x', `${(-y * 2 * MAX_TILT_DEGREES).toFixed(2)}deg`);
  card.style.setProperty('--tilt-y', `${(x * 2 * MAX_TILT_DEGREES).toFixed(2)}deg`);
}

function level(event: PointerEvent<HTMLElement>) {
  const card = (event.target as Element).closest<HTMLElement>('[data-tilt]');
  if (!card || card.contains(event.relatedTarget as Node | null)) return;
  card.style.removeProperty('--tilt-x');
  card.style.removeProperty('--tilt-y');
}

/** Renders nothing, so the Suspense around it hides no card while the address is not known. */
function HighlightedTeam() {
  const teamId = useSearchParams().get('team');
  useEffect(() => {
    const item = teamId ? document.getElementById(`team-card-${teamId}`) : null;
    if (!item) return;
    item.dataset.highlighted = '';
    item.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return () => {
      delete item.dataset.highlighted;
    };
  }, [teamId]);
  return null;
}

export function TeamsGrid({ className, children }: { className: string; children: ReactNode }) {
  return (
    <ul className={className} onPointerMove={tilt} onPointerOut={level}>
      <Suspense fallback={null}><HighlightedTeam /></Suspense>
      {children}
    </ul>
  );
}
