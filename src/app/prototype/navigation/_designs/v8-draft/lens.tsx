'use client';

// The lenses: what the middle shows of what is picked. Nobody: the league's screens. One team: the
// team, its matches, its line-up, its style; a player. Two: their match, their history, the
// preparation, a comparison; two players side by side.

import { useTranslations } from 'next-intl';
import React from 'react';
import { usePersona, useSeason } from '../../_shared/context';
import type { GoOptions } from '../../_shared/nav';
import { HeroWide, Label, Pane, PlayerAvatar } from '../../_shared/pieces/basics';
import { MatchRow } from '../../_shared/pieces/matches';
import { HeroStrip, PlayerPanel, statsTeam, TeamColor, TeamStyle } from '../../_shared/pieces/team';
import type { Place } from '../../_shared/places';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
import { ScheduleScreen } from '../../_shared/screens/ScheduleScreen';
import { chanceOf, eloOf, Lanes } from '../../_shared/screens/PrepScreen';
import type { Team } from '../../_shared/season/world';
import { Screen } from '../../_shared/screens/Screen';
import { tablesName } from '../../_shared/season/search';
import { t } from '../../_shared/text';
import { theirMatch, type Picks } from './picks';

export interface Lens { key: string; label: string; to: Place; query?: GoOptions['query'] }

export function useLenses(p: Picks): Lens[] {
  const season = useSeason();
  const persona = usePersona();
  const tt = useTranslations('v8');
  const { a, b } = p;
  if (p.family === 'mine' && persona.team) {
    return [
      ...(['matches', 'roster', 'availability'] as const).map((tab) => ({ key: tab, label: t(`account.tabs.${tab}`), to: { kind: 'account', tab } as Place })),
      { key: 'team', label: tt('teamPage'), to: persona.team.place },
    ];
  }
  if (p.family === 'two' && a && b) {
    const m = theirMatch(season, a, b);
    const q = (l: string) => ({ vs: b.slug, l });
    return [
      ...(m ? [{ key: 'match', label: tt(m.status === 'done' ? 'theirLast' : 'theirMatch'), to: m.place }] : []),
      { key: 'history', label: tt('history'), to: a.place, query: q('history') },
      { key: 'prep', label: t('places.prep'), to: { kind: 'prep', pair: [a.slug, b.slug] } },
      { key: 'compare', label: tt('compare'), to: a.place, query: q('compare') },
      ...(p.pa && p.pb ? [{ key: 'players', label: tt('players'), to: p.pa.place, query: { vs: b.slug, vp: p.pb.slug } }] : []),
    ];
  }
  if (p.family === 'one' && a) {
    const next = season.nextOf(a.id);
    const rival = next ? season.opponent(next, a.id) : null;
    return [
      { key: 'team', label: tt('team'), to: a.place },
      { key: 'heroes', label: tt('heroes'), to: a.place, query: { l: 'heroes' } },
      ...(rival ? [{ key: 'rival', label: tt('rival', { name: rival.name }), to: { kind: 'prep', pair: [a.slug, rival.slug] } as Place }] : []),
      ...(p.pa ? [{ key: 'player', label: p.pa.name, to: p.pa.place }] : []),
    ];
  }
  return [
    { key: 'schedule', label: tt('schedule'), to: { kind: 'schedule' } },
    { key: 'tables', label: season.has.lan ? t('places.swiss') : tablesName(season), to: { kind: season.has.lan ? 'swiss' : 'tables' } },
    ...(season.has.lan ? [{ key: 'bracket', label: t('places.lan'), to: { kind: 'lan' } as Place }] : season.has.bracket ? [{ key: 'bracket', label: t('places.bracket'), to: { kind: 'bracket' } as Place }] : []),
    { key: 'stats', label: t('places.stats'), to: { kind: 'stats' } },
    { key: 'cards', label: t('places.cards'), to: { kind: 'cards' } },
    ...(season.has.pickem ? [{ key: 'pickem', label: t('places.pickem'), to: { kind: 'pickem' } as Place }] : []),
    ...(season.has.fantasy ? [{ key: 'fantasy', label: t('places.fantasy'), to: { kind: 'fantasy' } as Place }] : []),
  ];
}

function Two({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">{children}</div>;
}

/** The middle for the current place and lens. */
/** On a large window the composed lenses are drawn larger, so they use the height they have. */
function Big({ children }: { children: React.ReactNode }) {
  const [zoom, setZoom] = React.useState(1);
  React.useLayoutEffect(() => {
    const set = () => setZoom(window.innerWidth >= 1800 ? Math.max(1, Math.min(1.5, window.innerHeight / 940)) : 1);
    set();
    window.addEventListener('resize', set);
    return () => window.removeEventListener('resize', set);
  }, []);
  return <div className="h-full" style={zoom > 1 ? { zoom } : undefined}>{children}</div>;
}

export function LensBody(props: { place: Place; picks: Picks }) {
  const body = <LensInner {...props} />;
  const own = ['team', 'prep'].includes(props.place.kind) || (props.place.kind === 'player' && !!props.picks.pb);
  return own ? <Big>{body}</Big> : body;
}

function LensInner({ place, picks }: { place: Place; picks: Picks }) {
  const season = useSeason();
  const tt = useTranslations('v8');
  const { a, b, lens } = picks;
  if (place.kind === 'team' && a) {
    if (b && lens === 'history') {
      const met = season.h2h(a.id, b.id).filter((m) => m.status !== 'bye');
      return (
        <Screen heading={null}>
          <Chances a={a} b={b} />
          <div className="pt-2">
            <Label right={met.length ? t('common.matches', { n: met.length }) : undefined}>{tt('history')}</Label>
            {met.length ? met.map((m) => <MatchRow key={m.id} match={m} />) : <p className="py-4" style={{ color: 'var(--ink-muted)' }}>{tt('neverMet')}</p>}
            <div className="mt-8"><Two><TeamColor team={a}><Matches team={a} limit={8} /></TeamColor><TeamColor team={b}><Matches team={b} limit={8} /></TeamColor></Two></div>
          </div>
        </Screen>
      );
    }
    if (b) {
      return (
        <Screen heading={null}>
          <Chances a={a} b={b} />
          <Two><TeamColor team={a} className="self-start"><TeamStyle team={a} /></TeamColor><TeamColor team={b} className="self-start"><TeamStyle team={b} /></TeamColor></Two>
        </Screen>
      );
    }
    if (lens === 'heroes') return <Screen heading={null}><TeamColor team={a}><Heroes team={a} /></TeamColor></Screen>;
    return (
      <Screen heading={null}>
        <TeamColor team={a}>
          <div className="grid gap-x-10 gap-y-8 pt-4 lg:grid-cols-2 2xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <Matches team={a} />
            <div className="self-start"><TeamStyle team={a} /></div>
            <div className="lg:max-2xl:col-span-2"><Heroes team={a} compact /></div>
          </div>
        </TeamColor>
      </Screen>
    );
  }
  if (place.kind === 'prep' && a && b) {
    const met = season.h2h(a.id, b.id).filter((m) => m.status === 'done');
    return (
      <Screen heading={null}>
        <div className="grid gap-x-12 gap-y-8 2xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="min-w-0"><Chances a={a} b={b} /><Lanes a={a} b={b} /></div>
          <div className="min-w-0 grid gap-8 content-start pt-4">
            {met.length > 0 && <div><Label>{t('match.h2h')}</Label>{met.map((m) => <MatchRow key={m.id} match={m} />)}</div>}
            <Two><TeamColor team={a}><BansOf team={a} /></TeamColor><TeamColor team={b}><BansOf team={b} /></TeamColor></Two>
          </div>
        </div>
      </Screen>
    );
  }
  if (place.kind === 'player' && picks.pa && picks.pb && a && b) {
    return (
      <Screen heading={null}>
        <h1 data-screen-title tabIndex={-1} className="sr-only">{`${picks.pa.name} – ${picks.pb.name}`}</h1>
        <Two><TeamColor team={a}><PlayerPanel player={picks.pa} heading={false} /></TeamColor><TeamColor team={b}><PlayerPanel player={picks.pb} heading={false} /></TeamColor></Two>
      </Screen>
    );
  }
  if (place.kind === 'player') return <Pane><PlaceScreenNoRoster place={place} /></Pane>;
  // The frame shows the live match (the header, the phone's strip): the schedule need not.
  if (place.kind === 'schedule') return <ScheduleScreen unit={place.unit} live={!season.liveMatch} />;
  return <PlaceScreen place={place} />;
}

function PlaceScreenNoRoster({ place }: { place: Extract<Place, { kind: 'player' }> }) {
  const season = useSeason();
  const team = season.team(place.team);
  const player = season.player(place.team, place.id);
  if (!team || !player) return <PlaceScreen place={place} />;
  return <Screen heading={null}><TeamColor team={team}><PlayerPanel key={player.id} player={player} /></TeamColor></Screen>;
}

/** Who is likelier to win a game, by Elo: the one fact the sides do not show. */
function Chances({ a, b }: { a: Team; b: Team }) {
  const season = useSeason();
  if (!season.hasStats) return null;
  const p = Math.round(chanceOf(season, a.id, b.id) * 100);
  return (
    <div className="mx-auto max-w-md pt-4 pb-6 text-center">
      <div className="flex items-baseline justify-between font-logik-extended-bold tabular-nums text-[22px]" style={{ color: 'var(--ink-heading)' }}><span>{p}%</span><span className="text-[12px] font-normal" style={{ color: 'var(--ink-muted)' }}>Elo {Math.round(eloOf(season, a.id))} · {Math.round(eloOf(season, b.id))}</span><span>{100 - p}%</span></div>
      <div className="mt-1.5 h-1.5 flex" style={{ background: 'var(--line)' }}><span style={{ width: `${p}%`, background: 'var(--accent)' }} /><span className="flex-1" style={{ background: 'var(--win)', opacity: 0.7 }} /></div>
    </div>
  );
}


/** A team's series, next first, as rows; the lens tab already names them. */
function Matches({ team, limit }: { team: Team; limit?: number }) {
  const season = useSeason();
  const mine = season.matchesOf(team.id);
  const list = [...mine.filter((m) => m.status !== 'done'), ...mine.filter((m) => m.status === 'done').sort((x, y) => y.end - x.end)].slice(0, limit);
  if (!list.length) return <p className="py-4" style={{ color: 'var(--ink-muted)' }}>{t('team.noMatches')}</p>;
  // Its own pane: a row follows the column's width, so a name never breaks by letters.
  return <Pane className="!h-auto">{list.map((m) => <MatchRow key={m.id} match={m} />)}</Pane>;
}

/** Each player's heroes: in the season, else in public games. */
function Heroes({ team, compact }: { team: Team; compact?: boolean }) {
  const season = useSeason();
  const model = season.hasStats ? season.model : null;
  return (
    <div className={compact ? 'grid gap-x-8 gap-y-4 md:grid-cols-2 2xl:grid-cols-1' : 'grid gap-x-10 gap-y-6 md:grid-cols-2 2xl:grid-cols-3'}>
      {team.players.filter((p) => !p.substitute).map((p) => {
        const x = model?.playerById.get(p.id);
        const heroes = x?.heroes.length ? x.heroes.map((h) => ({ heroId: h.heroId, n: h.games })) : p.recentHeroes.map(([heroId, n]) => ({ heroId, n }));
        return (
          <div key={p.id} className="min-w-0 grid grid-cols-[auto_minmax(0,1fr)] gap-3 items-center">
            <PlayerAvatar player={p} size={compact ? 32 : 44} />
            <div className="min-w-0">
              <p className="text-[13px] font-semibold truncate">{p.name} <span className="font-normal" style={{ color: 'var(--ink-muted)' }}>{p.role}</span></p>
              <div className="mt-1 grid grid-cols-5 gap-1">{heroes.slice(0, 5).map((h) => <span key={h.heroId} className="relative block"><HeroWide heroId={h.heroId} width="100%" /><span className="absolute bottom-0 right-0 text-[10px] font-bold bg-black/75 text-white px-1 tabular-nums">{h.n}</span></span>)}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** What a team bans and what is banned against it. */
function BansOf({ team }: { team: Team }) {
  const season = useSeason();
  const x = statsTeam(season, team.id);
  if (!x || !x.games.length) return null;
  return (
    <div className="grid gap-3 content-start">
      <p className="font-logik-extended-bold uppercase text-[13px]" style={{ color: 'var(--ink-heading)' }}>{team.name}</p>
      <HeroStrip title={t('team.bansBy')} items={x.bansBy.map((h) => ({ heroId: h.heroId, n: h.count }))} />
      <HeroStrip title={t('team.bansAgainst')} items={x.bansAgainst.map((h) => ({ heroId: h.heroId, n: h.count }))} />
    </div>
  );
}
