'use client';

// The prizes as a podium: gold on its own stage with the most room, silver and bronze under it, the
// special ones last. A wreath holds the place, and after the tournament the crest of the team that took it.
// Prizes come by category (fixtures/prizes.ts); hidden ones are left out. The organizer's own graphic
// can stand instead (`&prizes=grafika`), as on the live site.

import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { useTournament } from '@/context/TournamentContext';
import { useSeason } from '../context';
import { DEMO, PRIZES, type Prize } from '../fixtures/prizes';
import { PlaceLink, useNav } from '../nav';
import { Empty, TeamCrest } from '../pieces/basics';
import { usePickerOptions } from '../picker';
import type { Season } from '../season/season';
import type { Team } from '../season/world';
import { t } from '../text';
import { NotFoundScreen } from './NotFoundScreen';
import { Screen, type ScreenProps } from './Screen';
import './prizes.css';

type Tier = 'gold' | 'silver' | 'bronze' | 'special';
const PLACE: Record<Tier, string | null> = { gold: '1', silver: '2', bronze: '3', special: null };

/** Which medal a category is for, from its name, as on the live page. */
function tierOf(category: string): Tier {
  const c = category.toLowerCase();
  if (/^1\b|pierwsze|mistrz|zwyci|winner/.test(c)) return 'gold';
  if (/^2\b|drugie|wicemistrz|runner/.test(c)) return 'silver';
  if (/^3\b|trzecie/.test(c)) return 'bronze';
  return 'special';
}

/** The teams on the podium, as far as the bracket has decided them. */
function podium(season: Season): Partial<Record<Tier, Team | null>> {
  const played = [...season.bracket].filter((m) => m.status === 'done' && m.winnerId).sort((a, b) => b.end - a.end);
  const loser = (m: (typeof played)[number] | undefined) => (m ? season.team(m.winnerId === m.a ? m.b : m.a) : null);
  const final = season.champion ? played.find((m) => !m.nextWinner && m.side !== 'third_place') : undefined;
  if (!final) return {};
  const third = played.find((m) => m.side === 'third_place');
  return { gold: season.champion, silver: loser(final), bronze: third ? season.team(third.winnerId) : loser(played.find((m) => m.side === 'lower')) };
}

/** Two laurel branches in the medal's metal, open at the top. */
function Wreath({ tier }: { tier: Tier }) {
  const id = `pz-metal-${tier}`;
  const leaves = Array.from({ length: 9 }, (_, i) => {
    const a = ((172 - i * 16.5) * Math.PI) / 180;
    const x = 100 + 80 * Math.sin(a), y = 100 - 80 * Math.cos(a);
    const turn = (Math.atan2(-Math.sin(a), -Math.cos(a)) * 180) / Math.PI;
    const size = 0.86 + 0.3 * Math.sin((i / 8) * Math.PI);
    return { x, y, turn, size, i };
  });
  const leaf = 'M0 0C6 -7.500 17 -8 27 0C17 5.500 6 5 0 0Z';
  const branch = (
    <g>
      <path d="M103 180A80 80 0 0 0 144 33" fill="none" stroke={`url(#${id})`} strokeWidth="1.6" />
      {leaves.map((l) => (
        <g key={l.i} transform={`translate(${l.x.toFixed(1)} ${l.y.toFixed(1)})`}>
          <path d={leaf} transform={`rotate(${(l.turn + 34).toFixed(1)}) scale(${l.size.toFixed(2)})`} />
          <path d={leaf} transform={`rotate(${(l.turn - 30).toFixed(1)}) scale(${(l.size * 0.84).toFixed(2)} ${(-l.size * 0.84).toFixed(2)})`} opacity=".82" />
        </g>
      ))}
    </g>
  );
  return (
    <svg aria-hidden viewBox="-6 0 212 200" className="pz-laurel">
      <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="20" y1="10" x2="180" y2="190"><stop offset="0" stopColor="var(--m1)" /><stop offset=".5" stopColor="var(--m2)" /><stop offset="1" stopColor="var(--m3)" /></linearGradient></defs>
      <g fill={`url(#${id})`}>{branch}<g transform="translate(200 0) scale(-1 1)">{branch}</g></g>
    </svg>
  );
}

function Item({ prize, tier, lead, image }: { prize: Prize; tier: Tier; lead: boolean; image?: string }) {
  const cut = image ? prize.cut : undefined;
  const count = /^(\d+×)\s+(.*)$/.exec(prize.details);
  return (
    <li className={cn('pz-item', cut && 'pz-item-pic')} data-lead={lead && !cut ? '' : undefined}>
      {cut && <span aria-hidden className="pz-pic" style={{ '--x': cut[0], '--y': cut[1], '--w': cut[2], '--h': cut[3], backgroundImage: `url("${image}")` } as React.CSSProperties} />}
      {lead && !cut && tier !== 'special'
        ? <span className="pz-big font-logik-extended-bold" style={{ '--len': Math.max(7, Math.min(16, prize.details.length)) } as React.CSSProperties}>{prize.details}</span>
        : <span className="pz-name">{count ? <><b>{count[1]}</b> {count[2]}</> : prize.details}</span>}
      {prize.description && <span className="pz-why">{prize.description}</span>}
    </li>
  );
}

function Category({ name, tier, prizes, team, decided, image }: { name: string; tier: Tier; prizes: Prize[]; team?: Team | null; /** A team beside it has its name here, so the line stays free. */ decided?: boolean; image?: string }) {
  const pictures = Boolean(image && prizes.some((p) => p.cut));
  return (
    <section className="pz-tier" data-tier={tier} data-pictures={pictures ? '' : undefined}>
      {PLACE[tier] && (
        <div className="pz-wreath" data-won={team ? '' : undefined}>
          <Wreath tier={tier} />
          {team ? <PlaceLink to={team.place} aria-label={team.name} className="pz-in"><TeamCrest team={team} size={112} /></PlaceLink> : <span aria-hidden className="pz-in pz-digit font-logik-extended-bold">{PLACE[tier]}</span>}
        </div>
      )}
      <h2 className={cn('pz-title', tier !== 'special' && 'font-logik-extended-bold')}>{name}</h2>
      {team ? <PlaceLink to={team.place} className="pz-team">{team.name}</PlaceLink> : decided && <span className="pz-team">&nbsp;</span>}
      <ul className="pz-list">{prizes.map((p, i) => <Item key={i} prize={p} tier={tier} lead={i === 0} image={image} />)}</ul>
    </section>
  );
}

export function PrizesScreen(props: ScreenProps) {
  const season = useSeason();
  const nav = useNav();
  const { tournament } = useTournament();
  const asked = nav.query('prizes');
  const { bundle, slug } = season.world;
  const graphic = tournament?.prizesDisplayMode === 'image' ? tournament.prizesImageUrl : undefined;
  const list = PRIZES[slug] ?? (season.has.prizes ? { prizes: bundle.prizes.map((p): Prize => ({ category: p.category, details: p.details || p.description, description: p.details ? p.description : undefined })) } : DEMO);
  const mode = graphic && asked === 'grafika' ? 'grafika' : 'kategorie';
  usePickerOptions(useMemo(() => (graphic ? [{ label: 'Nagrody', value: mode, values: [{ value: 'kategorie', text: 'Kategorie' }, { value: 'grafika', text: 'Grafika organizatora' }], pick: (v: string) => nav.setQuery({ prizes: v === 'kategorie' ? null : v }) }] : []), [graphic, mode, nav]));
  if (!season.has.prizes && asked !== 'demo') return <NotFoundScreen {...props} />;

  const shown = list.prizes.filter((p) => p.visible !== false);
  const groups = [...new Set(shown.map((p) => p.category))].map((name) => ({ name, tier: tierOf(name), prizes: shown.filter((p) => p.category === name) }));
  const won = podium(season);
  const of = (...tiers: Tier[]) => groups.filter((g) => tiers.includes(g.tier)).sort((a, b) => tiers.indexOf(a.tier) - tiers.indexOf(b.tier));
  const row = (key: string, items: typeof groups) => (items.length ? (
    <div className={key} data-n={items.length}>{items.map((g) => <Category key={g.name} {...g} team={won[g.tier]} decided={items.some((x) => won[x.tier])} image={graphic} />)}</div>
  ) : null);
  return (
    <Screen {...props} heading={t('places.prizes')} scroll={false} fit={false}>
      {mode === 'grafika' ? (
        // The graphic keeps its size on a narrow pane and is swiped sideways.
        // eslint-disable-next-line @next/next/no-img-element
        <div className="overflow-x-auto nav-scroll -mx-[var(--site-gutter)] px-[var(--site-gutter)] sm:mx-0 sm:px-0"><img src={graphic} alt={shown.map((p) => `${p.category}: ${p.details}`).join(', ')} className="mx-auto w-[760px] max-w-none sm:w-full sm:max-w-[1200px] object-contain" /></div>
      ) : shown.length === 0 ? <Empty>{t('prizes.none')}</Empty> : (
        <div className="pz">
          {row('pz-first', of('gold'))}
          {row('pz-next', of('silver', 'bronze'))}
          {row('pz-special', of('special'))}
          {list.footnote && <p className="pz-foot">{list.footnote}</p>}
        </div>
      )}
    </Screen>
  );
}
