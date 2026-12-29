'use client';

// The visitor's own team, lit in every table of the page. Known only in the browser, so the stored
// page is the same for everybody; one short rule for the rows the server drew.

import { useFrame } from '@/features/site/frame';

export function OwnRows() {
  const team = useFrame().visitor.places.team?.id;
  return team ? <style>{`.st-row[data-team="${CSS.escape(team)}"]{background:var(--site-accent-wash)}`}</style> : null;
}
