'use client';

// Kolekcja bohaterów ("Album"): the heroes a team has played light up among all there are; its favourite
// stands beside.

import { useMemo } from 'react';
import type { CollectionView } from '../../domain/views/collection';
import { useStats, useWords, vars } from '../stats-context';
import { useClub } from '../use-choice';
import { TeamPick } from '../kit/Fan';
import { StatsPage } from '../kit/form';
import { Fit, HeroWide, Muted, Stand } from '../kit/parts';
import './collection.css';

/**
 * The largest tile with which every hero fits: for each number of tiles in a row, what the width and the
 * height of the album leave for one, and the best of those. The style sheet has the two sizes.
 */
function tileOf(groups: CollectionView['groups']): string {
  const each = Array.from({ length: 24 }, (_, i) => i + 6).map((n) => {
    const lines = groups.reduce((sum, g) => sum + Math.ceil(g.heroes.length / n), 0);
    return `min((var(--room) - 6px) / ${n} - 4px, ((var(--tall) - 104px) / ${lines} - 4px) / .5625)`;
  });
  return `max(40px, min(96px, max(${each.join(', ')})))`;
}

export function Collection({ view }: { view: CollectionView }) {
  const t = useWords();
  const { clubs, hero } = useStats();
  const [club, pick] = useClub(view.first);
  const tile = useMemo(() => tileOf(view.groups), [view.groups]);
  const heroes = view.teams.find((x) => x.id === club.id)?.heroes ?? [];
  const own = new Map(heroes.map(([id, games, wins]) => [id, { games, wins }]));
  const ranked = view.teams.flatMap((x) => clubs.find((c) => c.id === x.id) ?? []);
  const size = new Map(view.teams.map((x) => [x.id, String(x.heroes.length)]));
  const all = view.groups.reduce((n, g) => n + g.heroes.length, 0);
  const favourite = heroes[0];
  return (
    <StatsPage>
      <div className="coll-pick"><TeamPick on={club.id} pick={pick} clubs={ranked} h="var(--pick)" value={(id) => size.get(id) ?? ''} /></div>
      <div key={club.id} className="coll">
        <div className="coll-album" style={vars({ '--tile': tile })}>
          {view.groups.map((g) => (
            <section key={g.attr}>
              <h2 className="coll-attr"><b data-attr={g.attr}>{t(`attribute.${g.attr}`)}</b><Muted>{t('someOf', { n: g.heroes.filter((h) => own.has(h.id)).length, all: g.heroes.length })}</Muted></h2>
              <div className="coll-tiles">
                {g.heroes.map((h) => {
                  const u = own.get(h.id);
                  return <span key={h.id} className="coll-tile" data-own={u ? '' : undefined} data-tip-title={h.name} data-tip={u && `${u.wins}:${u.games - u.wins}`}><HeroWide hero={h.id} width="var(--w)" />{u && u.games > 1 && <b>{u.games}</b>}</span>;
                })}
              </div>
            </section>
          ))}
        </div>
        <div className="coll-side">
          {favourite && <Stand hero={favourite[0]} h="var(--stage)" big />}
          <span className="block mt-5"><Fit text={club.name} max={32} min={14} /></span>
          <span className="flex items-baseline gap-2 mt-1"><b className="coll-count font-logik-extended-bold">{heroes.length}</b><Muted className="text-[17px]">{t('collection.of', { all })}</Muted></span>
          {favourite && <span className="block mt-3">{t.rich('collection.most', { hero: hero(favourite[0]), result: `${favourite[2]}:${favourite[1] - favourite[2]}`, b: (x) => <b>{x}</b> })}</span>}
        </div>
      </div>
    </StatsPage>
  );
}
