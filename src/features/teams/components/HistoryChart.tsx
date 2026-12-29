'use client';

// A player's games of the season as a chart of the points, from left to right, each game as high as its
// points; the line over it tells the game under the pointer, at first the best one. A game leads to its
// match. Won or lost shows three times: the letter, the light, the greyed hero. The places are shares
// of the chart's own box, so nothing is measured.

import { useTranslations } from 'next-intl';
import { useState, type CSSProperties } from 'react';
import type { HeroFaces } from '../domain/heroes';
import type { PlayerGame } from '../domain/player-page';
import { Crest, Fit, Hero, matchPlace, Picture, PlaceLink } from './parts';
import { useTeams, vars } from './teams-context';

/** Games one after another of one match: its opponent stands once under them. */
interface SeriesOf { from: number; to: number; game: PlayerGame }

export function seriesOf(games: readonly PlayerGame[]): SeriesOf[] {
  return games.reduce<SeriesOf[]>((out, game, i) => {
    const last = out.at(-1);
    if (last?.game.match === game.match) last.to = i;
    else out.push({ from: i, to: i, game });
    return out;
  }, []);
}

/** The scale: from zero (or the worst game under it) to the best one, with a line every five points. */
export function scaleOf(points: readonly number[]): { at: (v: number) => number; ticks: number[] } {
  const hi = Math.max(...points, 0), lo = Math.min(0, ...points);
  const first = Math.ceil(lo / 5) * 5;
  const ticks = Array.from({ length: Math.max(1, Math.floor((hi - first) / 5) + 1) }, (_, i) => first + i * 5);
  return { at: (v) => 1 - (v - lo) / Math.max(1, hi - lo), ticks };
}

function Letter({ won }: { won: boolean }) {
  const t = useTranslations('teamPage');
  return <span className="tm-letter" data-won={won ? '' : undefined}><span aria-hidden>{t(won ? 'wonShort' : 'lostShort')}</span><span className="sr-only">{t(won ? 'won' : 'lost')}</span></span>;
}

const shown = (points: number | null) => (points === null ? '–' : points.toFixed(1));

/** The chosen game in full. */
function Detail({ game, faces, em }: { game: PlayerGame; faces: HeroFaces; em: number | undefined }) {
  const t = useTranslations('teamPage');
  const kda = game.kda.join('/');
  return (
    <PlaceLink to={matchPlace({ id: game.match })} className="tm-detail" data-lost={game.won ? undefined : ''} aria-label={t('toMatch', { team: game.rivalName })}>
      <span className="tm-detail-hero"><Hero id={game.hero} faces={faces} /><Letter won={game.won} /></span>
      <span className="tm-detail-words">
        <Fit text={game.rivalName} em={em} max="17px" min="11px" />
        <small>{[game.date, game.round].filter(Boolean).join(' · ')}</small>
        <small className="tm-detail-inline"><b>{kda}</b> · {game.gpm} GPM</small>
      </span>
      <span className="tm-detail-number"><b className="font-logik-extended-bold">{kda}</b><small>K/D/A</small></span>
      <span className="tm-detail-number"><b className="font-logik-extended-bold">{game.gpm}</b><small>GPM</small></span>
      <span className="tm-detail-number tm-detail-points"><b className="font-logik-extended-bold">{shown(game.points)}</b><small>{t('points')}</small></span>
    </PlaceLink>
  );
}

export function HistoryChart({ games, faces }: { games: PlayerGame[]; faces: HeroFaces }) {
  const t = useTranslations('teamPage');
  const { byId } = useTeams();
  const [at, setAt] = useState<string | null>(null);
  const points = games.flatMap((g) => (g.points === null ? [] : [g.points]));
  const best = Math.max(...points);
  const game = games.find((g) => g.id === at) ?? games.find((g) => g.points === best) ?? games[games.length - 1];
  const { at: place, ticks } = scaleOf(points);
  const mean = points.reduce((s, x) => s + x, 0) / Math.max(1, points.length);
  const rival = game.rival ? byId.get(game.rival) : undefined;
  return (
    <div className="tm-chart">
      <Detail game={game} faces={faces} em={rival?.fit.text} />
      <div className="tm-plot" style={vars({ '--n': games.length })}>
        <div className="tm-plot-in">
          {ticks.map((v) => <span key={v} aria-hidden className="tm-tick" data-zero={v === 0 ? '' : undefined} style={vars({ '--y': place(v) })}><i>{v}</i></span>)}
          {points.length > 0 && <span aria-hidden className="tm-mean" style={vars({ '--y': place(mean) })}><i>{t('average', { n: mean.toFixed(1) })}</i></span>}
          {games.map((g, i) => {
            const y = place(g.points ?? 0);
            const zero = place(0);
            const style: CSSProperties = vars({ '--i': i, '--y': y, '--from': Math.min(y, zero), '--span': Math.abs(zero - y) });
            const point = () => setAt(g.id);
            return (
              <PlaceLink key={g.id} to={matchPlace({ id: g.match })} className="tm-dot" style={style} data-lost={g.won ? undefined : ''} data-on={g === game ? '' : undefined}
                aria-label={`${faces[g.hero]?.name ?? ''}, ${shown(g.points)}, ${t('toMatch', { team: g.rivalName })}`} onPointerEnter={point} onFocus={point}>
                <i aria-hidden className="tm-stem" />
                <span className="tm-dot-hero"><Picture src={faces[g.hero]?.icon ?? null} alt="" fallback={null} /><Letter won={g.won} /></span>
              </PlaceLink>
            );
          })}
        </div>
        {seriesOf(games).map((s) => (
          <span key={`${s.game.match}-${s.from}`} className="tm-foot" style={vars({ '--i': s.from, '--k': s.to - s.from + 1 })}>
            <Crest team={(s.game.rival && byId.get(s.game.rival)) || { name: s.game.rivalName, tag: null, logo: null }} /><small>{s.game.date}</small>
          </span>
        ))}
      </div>
    </div>
  );
}
