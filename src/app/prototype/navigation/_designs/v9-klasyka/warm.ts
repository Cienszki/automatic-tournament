'use client';

// While the visitor reads the first page, the pictures of the pages they are likely to open next: every
// team's crest, then the faces and heroes of the team Drużyny opens on. Quietly, at low priority.

import { useEffect } from 'react';
import { heroImg } from '@/lib/stats-lab/heroes';
import { crestSrc } from '../../_shared/fixtures/crests';
import { teamsInOrder } from '../../_shared/season/order';
import type { Season } from '../../_shared/season/season';
import type { Team } from '../../_shared/season/world';

const asked = new Set<string>();
/** The pictures already in the browser: Drużyny is then drawn at once, so the page change's mist has a page to draw. */
export const loaded = new Set<string>();

export function useWarmPictures(season: Season, mine: Team | null, ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    const id = window.setTimeout(() => {
      const first = mine ?? teamsInOrder(season)[0];
      const games = first && season.hasStats ? season.model.games.filter((g) => g.perfs.some((p) => p.tid === first.id)).slice(-6) : [];
      const heroes = new Set([...games.flatMap((g) => g.perfs.map((p) => p.heroId)), ...(first?.players ?? []).flatMap((p) => p.recentHeroes.slice(0, 3).map(([h]) => h))]);
      const urls = [...season.teams.flatMap((t) => (t.logoUrl ? [crestSrc(t.logoUrl)] : [])), ...(first?.players ?? []).flatMap((p) => (p.avatar ? [p.avatar] : [])), ...[...heroes].filter((h) => h > 0).map((h) => heroImg(h))].filter((u): u is string => !!u);
      for (const u of urls) {
        if (asked.has(u)) continue;
        asked.add(u);
        const i = new Image();
        i.fetchPriority = 'low';
        i.src = u;
        i.decode().then(() => { loaded.add(u); }, () => {});
      }
    }, 600);
    return () => window.clearTimeout(id);
  }, [season, mine, ready]);
}
