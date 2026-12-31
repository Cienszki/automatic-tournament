'use client';

// Statystyki: the hub of the season and all 23 live pages, drawn at the season's
// moment. Rankingi is rebuilt: the live one reads Firestore.

import dynamic from 'next/dynamic';
import React from 'react';
import { LIVE_PAGES, PAGE_BY_ID, pageTitle } from '../catalog';
import { ScaledStage } from '@/components/ui/ScaledStage';
import { performanceRankings, RANKING_ROLES } from '@/features/stats';
import { cn } from '@/lib/utils';
import { useSeason } from '../context';
import { PlaceLink } from '../nav';
import { Empty, useBox } from '../pieces/basics';
import { HeroButtons } from '../pieces/links';
import { useVariant } from '../picker';
import { StatsStage } from '../stats-stage';
import { StatsBefore, StatsHub } from './StatsHub';
import { t } from '../text';
import { NotFoundScreen } from './NotFoundScreen';
import { Screen, type ScreenProps } from './Screen';
import { GAME_VIEWS, VERSIONS } from './stats98';

const Wait = () => <div className="h-full" />;
const VIEWS = new Map(LIVE_PAGES.filter((p) => p.id !== 'rankingi').map((p) => [p.id, dynamic(p.load, { ssr: false, loading: Wait })]));

/**
 * The live pages are laid out for a fixed height and never scroll. A pane that is too low scrolls the
 * whole page instead. On a narrow one a page either stacks (and gets the height that needs) or, when
 * it was never laid out for a phone, keeps the layout of a `wide` pane, made as small as stays
 * readable and panned sideways for the rest.
 */
function Stage({ children, narrow, wide, fromRight }: { children: React.ReactNode; narrow: number; wide?: number; /** What the visitor does stands on the right: a panned page opens there. */ fromRight?: boolean }) {
  const [ref, box] = useBox<HTMLDivElement>();
  const shrunk = wide !== undefined && box.w > 0 && box.w < wide;
  const scale = shrunk ? Math.min(1, Math.max(0.7, box.w / wide)) : 1;
  const height = shrunk ? Math.max(box.h / scale, 640) : box.w >= 1024 ? Math.max(box.h, 660) : box.w >= 640 ? Math.max(box.h, narrow * 0.8) : Math.max(box.h, narrow);
  const width = shrunk ? wide : undefined;
  React.useEffect(() => { if (shrunk && fromRight && ref.current) ref.current.scrollLeft = ref.current.scrollWidth; }, [shrunk, fromRight, ref]);
  return (
    <div ref={ref} className={cn('h-full min-h-[420px] overflow-y-auto nav-scroll', shrunk ? 'overflow-x-auto' : 'overflow-x-hidden')}>
      {box.w > 0 && (
        <div style={shrunk ? { width: wide * scale, height: height * scale } : undefined}>
          <div className={cn('[&_.lg\:pr-14]:!pr-[var(--site-gutter)]', shrunk && 'pane origin-top-left')} style={{ width, height, transform: shrunk ? `scale(${scale})` : undefined }}>
            <ScaledStage className="flex flex-col">{children}</ScaledStage>
          </div>
        </div>
      )}
    </div>
  );
}

function NoGames() {
  return <div className="flex flex-col items-center"><Empty>{t('stats.empty')}</Empty><HeroButtons className="justify-center" /></div>;
}

/** Przegląd: the hub of the season (StatsHub.tsx); it fits the window by itself. Before the first game, the earlier editions. */
export function StatsScreen(props: ScreenProps) {
  const season = useSeason();
  return (
    <Screen {...props} heading={t('places.stats')} scroll={false} fit={false} className="ov-page !pb-0">
      {season.hasStats ? <StatsHub /> : <StatsBefore fallback={<NoGames />} />}
    </Screen>
  );
}

/** The narrowest layout each page was made for; the others stack by themselves. */
const WIDE: Record<string, number> = {
  liderzy: 1040, dossier: 1040, blizniacy: 1040, odciski: 1040, kolekcja: 1040, draft: 1040, kronika: 1040, dotadle: 900, gielda: 900, meta: 800, 'kto-to': 760,
  'wyzej-nizej': 600, historie: 560, laboratorium: 560, wyscig: 500, osiagniecia: 500, tiery: 500, elo: 900,
};

export function StatsPageScreen({ id, ...props }: ScreenProps & { id: string }) {
  const season = useSeason();
  const page = PAGE_BY_ID.get(id);
  if (!page) return <NotFoundScreen {...props} />;
  const heading = pageTitle(page, season.format);
  if (!season.hasStats) return <Screen {...props} heading={heading}><NoGames /></Screen>;
  const Game = GAME_VIEWS[id];
  if (Game) return <OpenPage {...props} heading={heading}><Game /></OpenPage>;
  return <Versions key={id} id={id} heading={heading} {...props} />;
}

/** A page in the overview's language: it fills the window by itself. */
export function OpenPage({ heading, children, ...props }: ScreenProps & { heading: string; children: React.ReactNode }) {
  return <Screen {...props} heading={heading} scroll={false} fit={false} className="ov-page !pb-0">{children}</Screen>;
}

/** Version 1 is the page as it is today; 2 and 3 are design round 10 (stats98). The picker changes them. */
function Versions({ id, heading, ...props }: ScreenProps & { id: string; heading: string }) {
  const list = VERSIONS[id];
  const n = useVariant(`stats-${id}`, heading, ['Obecna', ...list.map(([name]) => name)], 2);
  const New = list[n - 2]?.[1];
  if (New) return <OpenPage {...props} heading={heading}><New /></OpenPage>;
  if (id === 'rankingi') return <Screen {...props} heading={heading}><Rankings /></Screen>;
  const View = VIEWS.get(id)!;
  return (
    <div className="pt-2.5" style={{ height: 'max(520px, calc(100dvh - var(--v9-top, 0px) - var(--v9-band, 0px) - var(--v9-bottom, 0px)))' }}>
      <Screen {...props} heading={heading} scroll={false} gutter={false} className="!pb-0">
        <StatsStage view={id}><Stage narrow={820} wide={WIDE[id]} fromRight={id === 'dotadle'}><View /></Stage></StatsStage>
      </Screen>
    </div>
  );
}

/** Rankingi: the teams and every position by average score, as the live page lists them. */
export function Rankings() {
  const season = useSeason();
  const all = React.useMemo(() => performanceRankings(season.model), [season.model]);
  const team = new Map(season.world.teams.map((x) => [x.name, x]));
  const place = (name: string, teamName: string) => team.get(teamName)?.players.find((p) => p.name === name)?.place ?? team.get(teamName)?.place;
  const columns = [{ key: 'teams' as const, title: t('places.teams') }, ...(Object.keys(RANKING_ROLES) as (keyof typeof RANKING_ROLES)[]).map((key) => ({ key, title: RANKING_ROLES[key] }))];
  return (
    <div className="grid gap-x-8 gap-y-8 grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {columns.map((c) => (
        <section key={c.key} className="min-w-0">
          <h2 className="text-[13px] font-logik-extended-bold text-center pb-1.5 mb-1" style={{ color: 'var(--ink-heading)', borderBottom: '1px solid var(--line)' }}>{c.title}</h2>
          <ol>
            {all[c.key].map((r, i) => {
              const to = c.key === 'teams' ? team.get(r.name)?.place : place(r.name, r.teamName);
              const row = (
                <span className="flex items-center gap-2 py-1.5 text-[14px]">
                  <span className="w-5 text-right tabular-nums text-[12px]" style={{ color: 'var(--ink-muted)' }}>{i + 1}</span>
                  <span className={cn('flex-1 min-w-0 truncate', i === 0 && 'font-bold')} title={c.key === 'teams' ? r.name : `${r.name}, ${r.teamName}`}>{r.name}</span>
                  <span className="tabular-nums font-semibold" style={{ color: 'var(--ink-heading)' }}>{r.avgScore.toFixed(2)}</span>
                </span>
              );
              return <li key={`${r.name}-${r.teamName}`}>{to ? <PlaceLink to={to} className="block hover:bg-[var(--wash)]">{row}</PlaceLink> : row}</li>;
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
