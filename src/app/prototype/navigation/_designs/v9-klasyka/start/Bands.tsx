'use client';

// Below Start's first screen: one band for every place of the navigation, each a door to its place and each drawn
// its own way (WP-91; the member's own part is Mine.tsx): the caster's work, one team, the record beaten last, the games side by
// side, and the prizes when there are only one or two. A teaser shows a little and leaves the rest to its page.

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import React, { useEffect, useState } from 'react';
import { CHAMFER_CLIP as CHAMFER } from '@/components/ui/chamfer';
import { HeroRender } from '@/components/stats-lab/kit';
import { useNow, usePersona, useSeason } from '../../../_shared/context';
import { teamColor } from '../../../_shared/fixtures/crests';
import type { PrizeItem, PrizePool } from '../../../_shared/fixtures/prizes';
import { PICK_SHARES } from '../../../_shared/fixtures/startGames';
import { PlaceLink } from '../../../_shared/nav';
import { PlayerAvatar, TeamCrest } from '../../../_shared/pieces/basics';
import { useCastable } from '../../../_shared/pieces/casters';
import { MatchRow, Name } from '../../../_shared/pieces/matches';
import { RoleIcon } from '../../../_shared/pieces/team';
import type { Place } from '../../../_shared/places';
import { fantasyRounds, pickemLock, roundScores } from '../../../_shared/season/games';
import { finalOrder } from '../../../_shared/season/prizeRace';
import { words } from '../../../_shared/season/time';
import { ROLES } from '../../../_shared/season/world';
import { startRecords } from '../startRecords';
import { Area } from './Area';
import './bands.css';

const CardFan = dynamic(() => import('./CardFan'), { ssr: false, loading: () => <div className="sb-fan" style={{ height: 288 }} /> });

const Play = ({ to, children }: { to: Place; children: React.ReactNode }) => <PlaceLink to={to} className="sb-door sb-play font-logik-extended-bold" style={{ clipPath: CHAMFER }}>{children}</PlaceLink>;

/** "3–1", with the draws between when there are any. */
const recordText = (r: { w: number; d: number; l: number }) => (r.d ? `${r.w}–${r.d}–${r.l}` : `${r.w}–${r.l}`);

// -- Kącik castera -----------------------------------------------------------------------------------

export function CasterBand() {
  const t = useTranslations('v9');
  const season = useSeason();
  const persona = usePersona();
  const castable = useCastable();
  if (!persona.isCaster) return null;
  const free = season.upcoming.filter((m) => castable(m) === 'claim');
  if (!free.length) return null;
  return (
    <Area to={{ kind: 'caster' }} label={t('band.noCaster')}>
      <p className="sb-ask font-logik-extended-bold !mb-2">{t('band.noCasterN', { n: free.length })}</p>
      <div className="v9-results">{free.slice(0, 4).map((m) => <MatchRow key={m.id} match={m} showDay className="sb-match" />)}</div>
    </Area>
  );
}

// -- Drużyny: one team, another at every visit -------------------------------------------------------

export function TeamCard() {
  const t = useTranslations('v9');
  const season = useSeason();
  const reg = !season.drawn;
  const teams = reg ? season.signedUp : season.teams;
  const [dice, setDice] = useState<number | null>(null);
  useEffect(() => setDice(Math.random()), []);
  if (!teams.length || dice === null) return <div className="sb-team" />;
  const team = teams[Math.floor(dice * teams.length)];
  const r = season.recordOfTeam(team.id);
  const five = team.players.filter((p) => !p.substitute).slice(0, 5);
  const line = reg ? null : [season.champion?.id === team.id ? t('start.champion') : season.phase === 'stage' ? t('band.place', { n: season.rankOf(team.id) }) : null, r.w + r.d + r.l ? recordText(r) : null].filter(Boolean).join(' · ');
  return (
    <Area to={team.place} label={team.name}>
      <div className="sb-team">
        <TeamCrest team={team} size={200} />
        <div className="sb-team-text">
          <Name text={team.name} max={36} className="font-logik-extended-bold sb-team-name" />
          {line && <span className="sb-team-line">{line}</span>}
          <ul>{five.map((p) => <li key={p.id}><PlayerAvatar player={p} size={52} /><Name text={p.name} max={13.5} className="sb-player" /></li>)}</ul>
        </div>
      </div>
    </Area>
  );
}

// -- Statystyki: the record beaten last --------------------------------------------------------------

export function RecordCard() {
  const t = useTranslations('v9');
  const season = useSeason();
  const [r] = startRecords(season, 1);
  if (!r) return null;
  const h = r.holder;
  return (
    <Area to={{ kind: 'stats-page', id: 'rekordy' }} label={t('start.records')}>
      <div className="sb-rec">
        <span aria-hidden className="sb-rec-hero"><span><HeroRender heroId={r.heroId} sizes="500px" style={{ objectPosition: '50% 0' }} /></span></span>
        <div>
          <p className="sb-ask font-logik-extended-bold !mb-0">{t('band.newRecord')}</p>
          <p className="sb-rec-value font-logik-extended-bold">{r.text}</p>
          <p className="sb-rec-label">{r.label}</p>
          <div className="sb-holder">
            {h.kind === 'team' ? <TeamCrest team={h.team} size={40} /> : <PlayerAvatar player={{ name: h.name, avatar: h.avatar }} size={40} />}
            <span><b>{h.name}</b><span className="sb-quiet">{[r.opponent ? `${t('start.recordVs')} ${r.opponent.name}` : null, words(r.at, season.zone).dateLong].filter(Boolean).join(' · ')}</span></span>
          </div>
        </div>
      </div>
    </Area>
  );
}

// -- The games ---------------------------------------------------------------------------------------

export function PickemTeaser() {
  const t = useTranslations('v9');
  const season = useSeason();
  const now = useNow(60_000);
  const teams = [...(season.drawn ? season.teams : season.signedUp)].sort((a, b) => (b.seedMmr ?? b.totalMmr ?? 0) - (a.seedMmr ?? a.totalMmr ?? 0)).slice(0, PICK_SHARES.length);
  if (!teams.length) return null;
  const lock = pickemLock(season);
  const open = Number.isFinite(lock) && lock > now;
  const won = season.champion?.id;
  if (won && !teams.some((x) => x.id === won)) teams[teams.length - 1] = season.champion!;
  return (
    <Area to={{ kind: 'pickem' }} label={t('phone.words.pickem')} className="sb-game">
      <p className="sb-ask font-logik-extended-bold">{won ? t('band.whoWon') : t('band.whoWins')}</p>
      <ol className="sb-shares">
        {teams.map((x, i) => (
          <li key={x.id} data-out={won && won !== x.id ? '' : undefined} style={{ ['--c' as string]: teamColor(x), ['--n' as string]: PICK_SHARES[i] / PICK_SHARES[0] }}>
            <TeamCrest team={x} size={30} />
            <span className="sb-share"><span>{x.name}</span><i /></span>
            <b className="font-logik-extended-bold">{PICK_SHARES[i]}%</b>
          </li>
        ))}
      </ol>
      <div className="sb-game-foot"><Play to={{ kind: 'pickem' }}>{open ? t('band.play') : t('band.see')}</Play></div>
    </Area>
  );
}

function FantasyTeaser() {
  const t = useTranslations('v9');
  const season = useSeason();
  if (!season.hasStats) return null;
  // The last round that has points, and its best player at every position.
  const rounds = fantasyRounds(season).filter((r) => r.lock <= season.now);
  const found = [...rounds].reverse().map((r) => ({ r, scores: roundScores(season, r) })).find((x) => ROLES.every((role) => season.players.some((p) => p.role === role && x.scores.has(p.id))));
  if (!found) return null;
  const five = ROLES.map((role) => season.players.filter((p) => p.role === role && found.scores.has(p.id)).sort((a, b) => found.scores.get(b.id)! - found.scores.get(a.id)!)[0]).filter(Boolean);
  const max = Math.max(...five.map((p) => found.scores.get(p.id)!));
  return (
    <Area to={{ kind: 'fantasy' }} label={t('phone.words.fantasy')} className="sb-game">
      <p className="sb-ask font-logik-extended-bold">{t('band.bestFive')}</p>
      <ol className="sb-five">
        {five.map((p) => {
          const n = found.scores.get(p.id)!;
          const team = season.team(p.teamId);
          return (
            <li key={p.id} data-top={n === max ? '' : undefined} style={{ ['--c' as string]: team ? teamColor(team) : 'var(--accent)', ['--n' as string]: n / max }}>
              <div>
                <PlayerAvatar player={p} size={56} />
                <i><b className="font-logik-extended-bold">{n.toLocaleString('pl-PL', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}</b><RoleIcon role={p.role} className="w-5 h-5" /></i>
                <Name text={p.name} max={14} className="sb-player" />
              </div>
            </li>
          );
        })}
      </ol>
      <div className="sb-game-foot"><Play to={{ kind: 'fantasy' }}>{season.phase === 'over' ? t('band.see') : t('band.play')}</Play></div>
    </Area>
  );
}

export function GamesBand() {
  const t = useTranslations('v9');
  const season = useSeason();
  const pickem = season.has.pickem;
  const fantasy = season.has.fantasy && season.hasStats;
  const cards = season.has.cards && season.hasStats;
  const n = [pickem, fantasy, cards].filter(Boolean).length;
  if (!n) return null;
  return (
    <div className="sb-games" data-n={n}>
      {pickem && <PickemTeaser />}
      {fantasy && <FantasyTeaser />}
      {cards && <Area to={{ kind: 'cards' }} label={t('phone.words.cards')} className="sb-game"><p className="sb-ask font-logik-extended-bold">{t('band.lastCards')}</p><CardFan /><div className="sb-game-foot"><Play to={{ kind: 'cards' }}>{t('band.play')}</Play></div></Area>}
    </div>
  );
}

// -- Nagrody, for a tournament with one or two of them -----------------------------------------------

function Prize({ items }: { items: PrizeItem[] }) {
  const cash = items.find((x) => x.money);
  const rest = items.filter((x) => !x.money);
  return (
    <span className="sb-prize">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {rest.map((x) => x.pic && <img key={x.name} src={`/prototype-prizes/${x.pic}.webp`} alt="" draggable={false} />)}
      <span className="font-logik-extended-bold" data-cash={cash ? '' : undefined}>{cash ? cash.name : rest.map((x) => `${x.n ? `${x.n}× ` : ''}${x.name}`).join(', ')}</span>
    </span>
  );
}

export function PrizesBand({ pool }: { pool: PrizePool }) {
  const t = useTranslations('v9');
  const order = finalOrder(useSeason());
  return (
    <section className="sb-prizes" aria-label={t('start.prizes')}>
      {pool.places.map((p, i) => {
        const won = order[p.from - 1];
        return (
          <div key={p.from} data-metal={i ? 'silver' : 'gold'}>
            <span className="sb-mark font-logik-extended-bold">{p.from}</span>
            <Prize items={p.items} />
            {won && <PlaceLink to={won.place} className="sb-won"><TeamCrest team={won} size={32} /><span>{won.name}</span></PlaceLink>}
          </div>
        );
      })}
    </section>
  );
}
