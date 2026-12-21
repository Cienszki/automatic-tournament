'use client';

// A stats page: the live page itself. Its category and its name are the folder tabs above it (the
// frame draws them, Selectors.tsx), so the heading is for the screen reader only, and ← → (the keys)
// walk to the neighbours.

import { PAGE_BY_ID, pageTitle } from '@/components/stats-hub/catalog';
import { useSeason } from '../../_shared/context';
import { StatsPageScreen } from '../../_shared/screens/StatsScreens';

export function StatsPage({ id }: { id: string }) {
  const season = useSeason();
  const page = PAGE_BY_ID.get(id);
  return (
    <div className="h-full flex flex-col">
      {page && <h1 data-screen-title tabIndex={-1} className="sr-only">{pageTitle(page, season.format)}</h1>}
      <div className="flex-1 min-h-0"><StatsPageScreen id={id} title={false} /></div>
    </div>
  );
}
