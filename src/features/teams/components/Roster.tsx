'use client';

// Skład: the line-up in role order with each player's points and the heroes they play. Before the first
// game of the season their public games stand beside them instead. The rows share the column's height
// (teams.css), and an open player's row is lit and closes the panel.

import { useTranslations } from 'next-intl';
import type { HeroFaces } from '../domain/heroes';
import type { NameFits } from '../domain/band';
import type { RosterPlayer, HeroUse } from '../domain/team-page';
import { Avatar, Fit, Hero, Label, percent, PlaceLink, RoleIcon } from './parts';
import { useTeams, vars } from './teams-context';

/** `recent` and `both`: the players' public games beside them, the last six months, or those and all time. */
export type Strips = 'none' | 'recent' | 'both';

interface Props { team: string; players: RosterPlayer[]; coach: string | null; faces: HeroFaces; fits: NameFits; strips: Strips }

/** The five who play, then the others in one line under them, so every team's rows are as tall. */
function split(players: RosterPlayer[]) {
  const main = players.filter((p) => !p.substitute);
  return main.length >= 5 ? { main: main.slice(0, 5), more: [...main.slice(5), ...players.filter((p) => p.substitute)] } : { main: players, more: [] };
}

/** An open player's own link closes the panel; from player to player the history keeps one step. */
function usePlayerPlace(team: string) {
  const { player } = useTeams();
  return (slug: string) => ({
    to: slug === player ? { kind: 'team' as const, id: team } : { kind: 'player' as const, team, id: slug },
    replace: player !== null && slug !== player,
    'aria-current': slug === player ? ('true' as const) : undefined,
  });
}

function useMmr() {
  const t = useTranslations('teamPage');
  const { number } = useTeams();
  return (mmr: number | null) => (mmr ? t('mmrOf', { n: number(mmr) }) : null);
}

function Who({ p, fits, scored }: { p: RosterPlayer; fits: NameFits; scored: boolean }) {
  const t = useTranslations('teamPage');
  const mmr = useMmr();
  const under = [p.substitute ? t('substitute') : null, mmr(p.mmr)].filter(Boolean).join(' · ');
  return (
    <span className="tm-who">
      <RoleIcon role={p.role} />
      <Avatar name={p.name} src={p.avatar} className={scored && p.best ? 'tm-best' : ''} />
      <span className="tm-who-words"><Fit text={p.name} em={fits[p.name]?.text} max="var(--name)" min="11px" />{under && <small>{under}</small>}</span>
    </span>
  );
}

export function HeroGames({ list, faces }: { list: HeroUse[]; faces: HeroFaces }) {
  const t = useTranslations('teamPage');
  return <>{list.map((h) => (
    <span key={h.hero} className="tm-counted">
      <Hero id={h.hero} faces={faces} note={t('heroTip', { n: h.games, wr: percent(h.won / Math.max(1, h.games)) })} />
      <b>{h.games}</b>
    </span>
  ))}</>;
}

function Bench({ team, players, coach }: { team: string; players: RosterPlayer[]; coach: string | null }) {
  const t = useTranslations('teamPage');
  const place = usePlayerPlace(team);
  const mmr = useMmr();
  if (!players.length && !coach) return null;
  return (
    <p className="tm-bench">
      {players.length > 0 && <span>{t('substitute')}{players.map((p) => (
        <PlaceLink key={p.slug} {...place(p.slug)}><Avatar name={p.name} src={p.avatar} />{p.name}{p.mmr && <small>{mmr(p.mmr)}</small>}</PlaceLink>
      ))}</span>}
      {coach && <span>{t('coach')} <b>{coach}</b></span>}
    </p>
  );
}

const IN_ROW = 3;

export function Roster({ team, players, coach, faces, fits, strips }: Props) {
  const t = useTranslations('teamPage');
  const place = usePlayerPlace(team);
  const { main, more } = split(players);
  const scored = players.some((p) => p.score !== null);
  const recent = strips !== 'none' && players.some((p) => p.recent.length > 0 || p.overall.length > 0);
  const overall = strips === 'both' && recent;
  return (
    <section className="tm-col tm-roster" data-strips={overall ? 'both' : recent ? 'recent' : undefined}>
      <div className="tm-labels">
        <Label right={scored && <button type="button" className="tm-label-note" data-tip={t('pointsTip')}><u>{t('points')}</u></button>}>{t('roster')}</Label>
        {recent && <Label>{t('recentHeroes')}</Label>}
        {overall && <Label>{t('overallHeroes')}</Label>}
      </div>
      <div className="tm-room">
        {players.length === 0 && <p className="tm-note">{t('noRoster')}</p>}
        <ul className="tm-rows" style={vars({ '--rows': Math.max(5, main.length) })}>
          {main.map((p) => (
            <li key={p.slug}>
              <PlaceLink {...place(p.slug)} className="tm-player">
                <Who p={p} fits={fits} scored={scored} />
                <span className="tm-mini">{p.heroes.slice(0, IN_ROW).map((h) => <Hero key={h} id={h} faces={faces} />)}</span>
                {scored && <span className="tm-score font-logik-extended-bold" data-best={p.best ? '' : undefined} data-none={p.score === null ? '' : undefined}>{p.score === null ? '–' : p.score.toFixed(1)}</span>}
                {recent && <span className="tm-strip" data-empty={p.recent.length ? undefined : ''}><HeroGames list={p.recent} faces={faces} /></span>}
                {overall && <span className="tm-strip tm-strip-overall"><HeroGames list={p.overall} faces={faces} /></span>}
              </PlaceLink>
            </li>
          ))}
        </ul>
        <Bench team={team} players={more} coach={coach} />
      </div>
    </section>
  );
}

/** A team that has not played while others have: beside each player's row, what they play in public games. */
export function Pubs({ players, faces }: { players: RosterPlayer[]; faces: HeroFaces }) {
  const t = useTranslations('teamPage');
  const { main } = split(players);
  if (!main.some((p) => p.recent.length > 0)) return null;
  return (
    <section className="tm-col tm-pubs">
      <Label>{t('recentHeroes')}</Label>
      <div className="tm-room">
        <ul className="tm-rows" style={vars({ '--rows': Math.max(5, main.length) })}>
          {main.map((p) => <li key={p.slug} aria-label={p.name} className="tm-pub-row"><HeroGames list={p.recent.slice(0, IN_ROW)} faces={faces} /></li>)}
        </ul>
      </div>
    </section>
  );
}
