'use client';

// The lenses: what the middle shows of what is picked. Nobody: the league's screens. One team: the
// team, its matches, its line-up, its style; a player. Two: their match, their history, the
// preparation, a comparison; two players side by side.

import { useTranslations } from 'next-intl';
import React from 'react';
import { usePersona, useSeason } from '../../_shared/context';
import type { GoOptions } from '../../_shared/nav';
import { Label, Pane } from '../../_shared/pieces/basics';
import { MatchRow } from '../../_shared/pieces/matches';
import { PlayerPanel, RosterList, TeamColor, TeamMatches, TeamStyle } from '../../_shared/pieces/team';
import type { Place } from '../../_shared/places';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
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
    return [
      { key: 'team', label: tt('matches'), to: a.place },
      { key: 'roster', label: tt('roster'), to: a.place, query: { l: 'roster' } },
      { key: 'style', label: tt('style'), to: a.place, query: { l: 'style' } },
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
export function LensBody({ place, picks }: { place: Place; picks: Picks }) {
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
            <div className="mt-8"><Two><TeamColor team={a}><TeamMatches team={a} limit={8} /></TeamColor><TeamColor team={b}><TeamMatches team={b} limit={8} /></TeamColor></Two></div>
          </div>
        </Screen>
      );
    }
    if (b) {
      return (
        <Screen heading={null}>
          <Chances a={a} b={b} />
          <Two><TeamColor team={a}><TeamStyle team={a} /></TeamColor><TeamColor team={b}><TeamStyle team={b} /></TeamColor></Two>
        </Screen>
      );
    }
    if (lens === 'team') return <Screen heading={null}><TeamColor team={a}><NextBand team={a} /><div className="mx-auto max-w-4xl"><TeamMatches team={a} /></div></TeamColor></Screen>;
    if (lens === 'roster') return <Screen heading={null}><TeamColor team={a}><div className="mx-auto max-w-4xl"><RosterList team={a} /></div></TeamColor></Screen>;
    if (lens === 'style') return <Screen heading={null}><TeamColor team={a}><div className="mx-auto max-w-4xl"><TeamStyle team={a} /></div></TeamColor></Screen>;
  }
  if (place.kind === 'prep' && a && b) {
    const met = season.h2h(a.id, b.id).filter((m) => m.status === 'done');
    return (
      <Screen heading={null}>
        <Chances a={a} b={b} />
        <Lanes a={a} b={b} />
        {met.length > 0 && <div className="mt-8"><Label>{t('match.h2h')}</Label>{met.map((m) => <MatchRow key={m.id} match={m} />)}</div>}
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

/** The team's next match (or the live one), as a band above its list. */
function NextBand({ team }: { team: Team }) {
  const season = useSeason();
  const m = season.nextOf(team.id);
  if (!m) return null;
  return <div className="mx-auto max-w-4xl mb-6"><MatchRow match={m} /></div>;
}
