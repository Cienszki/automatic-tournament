// The line-ups before a match: a role a row, its name once between the two players, each with their
// MMR and their three most played heroes of the season. A stand-in for the whole series takes the
// player's place and says whom they replace; one for some games is named beside the player.

import { ArrowRightLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { heroImg, heroName } from '@/features/stats';
import type { RosterPlayer } from '../../domain/match-detail';
import type { MatchWindow } from '../../domain/match-window';
import { playerPlace, ToPlace } from './parts';
import { Face, Hero } from './pictures';

const PLAYERS = 5;
export const five = (roster: readonly RosterPlayer[]) => roster.filter((p) => !p.substitute).slice(0, PLAYERS);

export function PersonHeroes({ ids }: { ids: readonly number[] }) {
  return <>{ids.map((id) => <Hero key={id} src={heroImg(id) ?? null} alt={heroName(id)} />)}</>;
}

/** Who plays, their facts, and a word about a stand-in. */
function usePerson(p: RosterPlayer, role: boolean) {
  const t = useTranslations('match');
  const mmr = (text: string, n: number | null) => (n ? `${text}, ${t('mmr', { n })}` : text);
  const whole = p.standins.find((s) => !s.games.length);
  const who = whole ?? p;
  const notes = whole ? [mmr(t('replaces', { name: p.nickname }), p.mmr)]
    : p.standins.map((s) => mmr(t('inGames', { games: t('games', { n: s.games.length, list: s.games.join(', ') }), name: s.nickname }), s.mmr));
  const facts = [role && p.position ? t(`positions.${p.position}`) : null, who.mmr ? t('mmr', { n: who.mmr }) : null].filter(Boolean).join(' · ');
  return { who, isStandin: !!whole, notes, facts };
}

/** One person of a line-up; `left`: the first team's, drawn towards the middle; `role`: say their role. */
export function Person({ w, team, p, left, role = false }: { w: MatchWindow; team: string; p: RosterPlayer; left?: boolean; role?: boolean }) {
  const { who, isStandin, notes, facts } = usePerson(p, role);
  return (
    <ToPlace view={w.view} to={isStandin ? null : playerPlace(w, team, p.slug)} className={left ? 'mx-person mx-person-left' : 'mx-person'}>
      <Face name={who.nickname} src={who.avatarUrl} />
      <span className="mx-person-text">
        <span className="mx-person-name">{who.nickname}</span>
        {(facts || notes.length > 0) && (
          <span className="mx-person-sub">
            {facts && <span>{facts}</span>}
            {notes.map((note) => <span key={note} className="mx-person-note"><ArrowRightLeft aria-hidden />{note}</span>)}
          </span>
        )}
      </span>
      <span className="mx-person-heroes"><PersonHeroes ids={w.heroesOf(who.steamId64)} /></span>
    </ToPlace>
  );
}

/** What the three heroes beside each player are, said once over each team's. */
function HeroesHead() {
  const t = useTranslations('match');
  return (
    <div className="mx-heroes-head" aria-hidden>
      {[true, false].map((left) => <span key={String(left)} className={left ? 'mx-person mx-person-left' : 'mx-person'}><span className="mx-face" /><span className="mx-person-text" /><span className="mx-heroes-name">{t('mostPlayed')}</span></span>)}
    </div>
  );
}

/** The registered substitutes who do not stand in already. */
const reservesOf = (roster: readonly RosterPlayer[]) => {
  const playing = new Set(roster.flatMap((p) => p.standins.map((s) => s.steamId64 ?? s.nickname)));
  return roster.filter((p) => p.substitute && !playing.has(p.steamId64 ?? p.nickname));
};

function Reserves({ w, team, list, left }: { w: MatchWindow; team: string; list: readonly RosterPlayer[]; left?: boolean }) {
  return (
    <span className={left ? 'mx-reserves mx-reserves-left' : 'mx-reserves'}>
      {list.map((p) => <ToPlace key={p.nickname} view={w.view} to={playerPlace(w, team, p.slug)} className="mx-reserve"><Face name={p.nickname} src={p.avatarUrl} className="mx-face-s" />{p.nickname}</ToPlace>)}
      {!list.length && <span aria-hidden>–</span>}
    </span>
  );
}

export function Lineups({ w, a, b }: { w: MatchWindow; a: string; b: string }) {
  const t = useTranslations('match');
  const rosters = [a, b].map((id) => w.detail.rosters[id] ?? []);
  const [left, right] = rosters.map(five);
  const reserves = rosters.map(reservesOf);
  const rows = Math.max(left.length, right.length);
  if (!rows) return null;
  const heroes = [...left, ...right].some((p) => w.heroesOf((p.standins.find((s) => !s.games.length) ?? p).steamId64).length > 0);
  return (
    <div className="mx-lineups">
      {heroes && <HeroesHead />}
      {Array.from({ length: rows }, (_, i) => {
        const [x, y] = [left[i], right[i]];
        // One role for both is said once, between them; two different ones beside each player.
        const role = x?.position ?? y?.position ?? null;
        const same = !x?.position || !y?.position || x.position === y.position;
        return (
          <div key={i} className="mx-versus">
            {x ? <Person w={w} team={a} p={x} left role={!same} /> : <span />}
            <span className="mx-role">{same && role ? t(`positions.${role}`) : null}</span>
            {y ? <Person w={w} team={b} p={y} role={!same} /> : <span />}
          </div>
        );
      })}
      {reserves.some((list) => list.length > 0) && (
        <div className="mx-versus mx-versus-reserves"><Reserves w={w} team={a} list={reserves[0]} left /><span className="mx-role">{t('reserves')}</span><Reserves w={w} team={b} list={reserves[1]} /></div>
      )}
    </div>
  );
}
