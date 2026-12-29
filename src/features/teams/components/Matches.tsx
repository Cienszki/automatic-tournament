'use client';

// Mecze: the next match first, then the rest, the newest result first. An open series shows its games as
// both line-ups and leads to the match; when not all of them fit open, one is (the latest) and the
// others are one line each, which opens on a click while the open one closes, so the column keeps its
// height. The list turns by pages only when even the lines do not fit. How many fit, and whether all
// are open, is the style sheet's sum (teams.css) from the column's height, so the first paint is
// right; the script only reads its answer.

import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { HeroFaces } from '../domain/heroes';
import type { GameView, LineupHero, MatchList, MatchView } from '../domain/matches';
import { Crest, Fit, Hero, Label, matchPlace, PlaceLink } from './parts';
import { useTeams, vars } from './teams-context';

const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;

/** A match says "teraz" this long after its time; one still without a result later was moved or forgotten. */
const STARTED = 3 * HOUR;

/** The time now, once the page is in the browser (null in the server's HTML, which is kept between visits). */
export function useNow(every: number): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), every);
    return () => window.clearInterval(id);
  }, [every]);
  return now;
}

/** "za 3 dni" */
export function useUntil(): (left: number) => string {
  const t = useTranslations('teamPage.until');
  return (left) => {
    if (left <= 0) return t('now');
    const time = left < HOUR ? t('minutes', { n: Math.max(1, Math.round(left / MINUTE)) }) : left < 36 * HOUR ? t('hours', { n: Math.round(left / HOUR) }) : t('days', { n: Math.round(left / DAY) });
    return t('in', { time });
  };
}

function NextRow({ match }: { match: MatchView }) {
  const t = useTranslations('teamPage');
  const { byId } = useTeams();
  const now = useNow(30_000);
  const until = useUntil();
  const rival = match.rival ? byId.get(match.rival) : undefined;
  const name = rival?.name ?? t('tbd');
  const live = match.status === 'live';
  return (
    <div className="tm-next" data-live={live ? '' : undefined}>
      <PlaceLink to={matchPlace(match)} className="tm-over-all" aria-label={t('toMatch', { team: name })} />
      {rival ? <PlaceLink to={{ kind: 'team', id: rival.slug }} aria-label={t('toTeam', { team: name })} className="tm-next-crest"><Crest team={rival} /></PlaceLink> : <span className="tm-next-crest"><Crest team={undefined} /></span>}
      <span className="tm-next-words">
        <span className="tm-kicker">{live && <i aria-hidden className="site-live-dot" />}{live ? t('live') : t('next')}</span>
        <Fit text={name} em={rival?.fit.line} max="20px" min="11px" className="font-logik-extended-bold tm-caps" />
        <span className="tm-when">{[match.when, t('bo', { n: match.bestOf }), match.round].filter(Boolean).join(' · ')}</span>
      </span>
      {live && match.score ? <b className="tm-next-score font-logik-extended-bold">{match.score.join(':')}</b>
        : now !== null && match.at && now < Date.parse(match.at) + STARTED && <b className="tm-next-until font-logik-extended-bold">{until(Date.parse(match.at) - now)}</b>}
      <ChevronRight className="tm-mark" aria-hidden />
    </div>
  );
}

/** Where a line-up's portrait would be under 28 px wide, the game's small hero pictures are clearer (teams.css, `.tm-game`). */
const SMALL = '(max-width: 413px), (min-width: 764px) and (max-width: 871px), (min-width: 1320px) and (max-width: 1417px)';

const Lineup = ({ heroes, faces, won }: { heroes: LineupHero[]; faces: HeroFaces; won: boolean }) => (
  <span className="tm-lineup" data-lost={won ? undefined : ''}>{heroes.map((h) => <Hero key={h.hero} id={h.hero} faces={faces} note={h.name || undefined} icon={SMALL} />)}</span>
);

/** A game: both line-ups with the kills between them; the winner lit, the loser greyed. */
function Game({ game, faces }: { game: GameView; faces: HeroFaces }) {
  const t = useTranslations('teamPage');
  const minutes = t('minutes', { n: game.minutes });
  return (
    <span className="tm-game">
      <Lineup heroes={game.ours} faces={faces} won={game.won} />
      <span className="tm-kills font-logik-extended-bold"><b data-won={game.won ? '' : undefined}>{game.kills[0]}</b><i>–</i><b data-won={game.won ? undefined : ''}>{game.kills[1]}</b><small>{minutes}</small></span>
      <Lineup heroes={game.theirs} faces={faces} won={!game.won} />
      <small className="tm-minutes">{minutes}</small>
    </span>
  );
}

function Series({ match, faces, open, all, onOpen }: { match: MatchView; faces: HeroFaces; open: boolean; all: boolean; onOpen: () => void }) {
  const t = useTranslations('teamPage');
  const { byId } = useTeams();
  const rival = match.rival ? byId.get(match.rival) : undefined;
  const name = rival?.name ?? t('tbd');
  const games = match.games.length;
  // Only a series with games has something to open; any other line leads to its match at once.
  const opens = games > 0 && !open && !all;
  // The button that opened the series is gone then: the focus goes on to the link in its place.
  const link = useRef<HTMLAnchorElement>(null);
  const clicked = useRef(false);
  useEffect(() => {
    if (open && clicked.current) link.current?.focus({ preventScroll: true });
    clicked.current = false;
  }, [open]);
  return (
    <li className="tm-series" data-open={open ? '' : undefined} style={vars({ '--games': games })}>
      <div className="tm-series-line">
        {opens ? <button type="button" aria-expanded={false} aria-label={name} className="tm-over-all" onClick={() => { clicked.current = true; onOpen(); }} />
          : <PlaceLink ref={link} to={matchPlace(match)} aria-label={t('toMatch', { team: name })} className="tm-over-all" />}
        {rival ? <PlaceLink to={{ kind: 'team', id: rival.slug }} aria-label={t('toTeam', { team: name })} className="tm-series-crest"><Crest team={rival} /></PlaceLink> : <span className="tm-series-crest"><Crest team={undefined} /></span>}
        <span className="tm-series-words">
          <Fit text={name} em={rival?.fit.text} max="18px" min="12px" />
          <small>{[match.when, match.walkover ? t('walkover') : match.round].filter(Boolean).join(' · ')}</small>
        </span>
        {match.score && <b className="tm-series-score font-logik-extended-bold" data-result={match.result ?? undefined}>{match.score.join(':')}</b>}
        {opens ? <ChevronDown className="tm-mark" aria-hidden /> : <ChevronRight className="tm-mark" aria-hidden />}
      </div>
      {games > 0 && <PlaceLink to={matchPlace(match)} tabIndex={-1} className="tm-series-games">{match.games.map((g) => <Game key={g.id} game={g} faces={faces} />)}</PlaceLink>}
    </li>
  );
}

function Turn({ page, pages, from, to, all, onTurn }: { page: number; pages: number; from: number; to: number; all: number; onTurn: (page: number) => void }) {
  const t = useTranslations('teamPage');
  if (pages <= 1) return null;
  return (
    <span className="tm-turn">
      <button type="button" disabled={page === 0} onClick={() => onTurn(page - 1)} aria-label={t('newer')}><ChevronLeft aria-hidden /></button>
      {t('pageOf', { from, to, all })}
      <button type="button" disabled={page >= pages - 1} onClick={() => onTurn(page + 1)} aria-label={t('older')}><ChevronRight aria-hidden /></button>
    </span>
  );
}

/** The most rows the style sheet can show at once: the rest is never drawn. */
const MOST = 12;

/** What the style sheet decided for the column's height: how many series a page holds, and whether all stand open. */
function useShape(list: RefObject<HTMLUListElement>, key: string): { per: number; all: boolean } {
  const [shape, setShape] = useState({ per: MOST, all: false });
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const read = () => {
      const per = Number(getComputedStyle(el).getPropertyValue('--per')) || MOST;
      const all = (el.previousElementSibling as HTMLElement | null)?.offsetHeight === 1;
      setShape((was) => (was.per === per && was.all === all ? was : { per, all }));
    };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(read);
    if (el.parentElement) watch.observe(el.parentElement);
    return () => watch.disconnect();
  }, [list, key]);
  return shape;
}

export function Matches({ list, faces }: { list: MatchList; faces: HeroFaces }) {
  const t = useTranslations('teamPage');
  const ul = useRef<HTMLUListElement>(null);
  const { next, waiting, rest, most } = list;
  const { per, all } = useShape(ul, `${most.series}|${rest.length}`);
  const [page, setPage] = useState(0);
  const [asked, setAsked] = useState<string | null>(null);
  const pages = Math.max(1, Math.ceil(rest.length / per));
  const at = Math.min(page, pages - 1);
  const shown = rest.slice(at * per, at * per + MOST);
  const open = shown.slice(0, per).find((m) => m.id === asked)?.id ?? shown.find((m) => m.games.length > 0)?.id;
  const need = most.series * 54 + most.games * 44 + most.withGames * 12;
  const turn = (to: number) => { setPage(to); setAsked(null); };
  return (
    <section className="tm-col tm-matches">
      <Label right={<Turn page={at} pages={pages} from={at * per + 1} to={Math.min(rest.length, (at + 1) * per)} all={rest.length} onTurn={turn} />}>{t('matches')}</Label>
      {!next && !waiting && rest.length === 0 && <p className="tm-note">{t('noMatches')}</p>}
      {next && <NextRow match={next} />}
      {waiting && <p className="tm-next tm-next-none">{t(waiting === 'undated' ? 'nextUndated' : 'nextUnknown')}</p>}
      <div className="tm-room" data-few={rest.length <= 2 ? '' : undefined}
        style={vars({ '--need': `${need}px`, '--series': most.series, '--all-games': Math.max(1, most.games), '--with-games': most.withGames, '--in-series': most.inSeries })}>
        <i aria-hidden className="tm-all-open" />
        <ul ref={ul} key={at} className="tm-list">
          {shown.map((m) => <Series key={m.id} match={m} faces={faces} open={m.id === open} all={all} onOpen={() => setAsked(m.id)} />)}
        </ul>
      </div>
    </section>
  );
}
