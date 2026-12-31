/* eslint-disable max-lines-per-function -- the live game moved as it is; its new design (S17c) replaces it */

// Dotadle's three puzzles: what can be guessed, the columns, and how a guess compares with the answer.

import React from 'react';
import type { Model, PlayerX, TeamX, HeroX } from '../../domain/derive';
import { heroName } from '../../domain/heroes';
import { getHeroData } from '@/lib/hero-mapping';
import { fmtClock } from '../../domain/metrics';
import { eloTable } from '../../domain/teasers';
import { POS_OF, qualified } from '../../domain/season';
import { plural } from '@/lib/plural';
import { Avatar, HeroImg, TeamLogo } from '@/components/stats-lab/kit';

export const GREEN = '#2fbf71';
const YELLOW = '#e3b341';
const GREY = '#3a3d48';
export const norm = (s: string) => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '');

export type Mark = 'ok' | 'near' | 'no';
export const bg = (m: Mark) => (m === 'ok' ? GREEN : m === 'near' ? YELLOW : GREY);
export const EMOJI: Record<Mark, string> = { ok: '🟩', near: '🟨', no: '⬛' };
interface Cell { m: Mark; node: React.ReactNode; dir?: number }

const num = (a: number, b: number, tol: number): { m: Mark; dir: number } => ({ m: Math.abs(a - b) < 1e-9 ? 'ok' : Math.abs(a - b) <= tol ? 'near' : 'no', dir: b > a ? 1 : b < a ? -1 : 0 });

/** One puzzle kind: what can be guessed, the columns, and how a guess compares with the answer */
export interface Kind<T> {
  id: 'gracz' | 'bohater' | 'druzyna';
  label: string;
  ask: string;
  pool: T[];
  guessable: T[];
  key: (x: T) => string;
  name: (x: T) => string;
  img: (x: T, size: number) => React.ReactNode;
  cols: Array<{ label: string; tip: string }>;
  compare: (g: T, t: T) => Cell[];
  hints: (t: T) => [React.ReactNode, React.ReactNode];
  /** Hub view that explains the answer */
  page: string;
}

export function kinds(model: Model) {
  const elo = eloTable(model);
  const eloRank = new Map(elo.map((e, i) => [e.t.id, i + 1]));
  const groupOf = new Map<string, string>();
  for (const m of model.ds.matches) if (m.groupId) { groupOf.set(m.teamA, m.groupId); groupOf.set(m.teamB, m.groupId); }
  const groupName = (id?: string) => model.ds.groups?.find(g => g.id === id)?.name ?? '—';
  const topPlayerOf = (h: HeroX) => [...h.players].sort((a, b) => b.games - a.games)[0]?.player;
  const starOf = (t: TeamX) => [...t.players].filter(p => p.agg.score.avg != null).sort((a, b) => (b.agg.score.avg ?? 0) - (a.agg.score.avg ?? 0))[0];

  const player: Kind<PlayerX> = {
    id: 'gracz', label: 'Gracz', ask: 'Kim jest dzisiejszy gracz?', page: 'dossier',
    pool: qualified(model).sort((a, b) => a.id.localeCompare(b.id)),
    guessable: model.players.filter(p => p.games > 0),
    key: p => p.id, name: p => p.name,
    img: (p, s) => <Avatar player={p} size={s} />,
    cols: [
      { label: 'Drużyna', tip: 'Zielony: ta sama drużyna' },
      { label: 'Pozycja', tip: 'Zielony: ta sama · żółty: sąsiednia' },
      { label: 'Gry', tip: 'Strzałka: szukany ma więcej / mniej · żółty: różnica do 20%' },
      { label: '% wygr.', tip: 'Procent wygranych · żółty: do 5 p.p. różnicy' },
      { label: 'Pkt/grę', tip: 'Średnia punktów fantasy · żółty: do 1 pkt różnicy' },
      { label: 'Bohater', tip: 'Najczęściej grany · żółty: jest w trójce ulubionych szukanego' },
    ],
    compare: (g, t) => {
      const gp = POS_OF[g.role ?? ''] ?? 0; const tp = POS_OF[t.role ?? ''] ?? 0;
      const gh = g.heroes[0]?.heroId; const th = t.heroes.slice(0, 3).map(h => h.heroId);
      const games = num(g.games, t.games, t.games * 0.2);
      const wr = num(Math.round(g.wr * 100), Math.round(t.wr * 100), 5);
      const sc = num(Math.round((g.agg.score.avg ?? 0) * 10) / 10, Math.round((t.agg.score.avg ?? 0) * 10) / 10, 1);
      return [
        { m: g.teamId && g.teamId === t.teamId ? 'ok' : 'no', node: <TeamLogo team={g.team} size={30} /> },
        { m: gp && gp === tp ? 'ok' : gp && tp && Math.abs(gp - tp) === 1 ? 'near' : 'no', node: <span className="text-lg font-bold">{gp || '–'}</span> },
        { ...games, node: <span className="text-lg font-bold tabular-nums">{g.games}</span> },
        { ...wr, node: <span className="text-lg font-bold tabular-nums">{Math.round(g.wr * 100)}%</span> },
        { ...sc, node: <span className="text-lg font-bold tabular-nums">{(g.agg.score.avg ?? 0).toFixed(1)}</span> },
        { m: gh != null && gh === th[0] ? 'ok' : gh != null && th.includes(gh) ? 'near' : 'no', node: gh != null ? <HeroImg heroId={gh} className="rounded w-full h-full" /> : '–' },
      ];
    },
    hints: t => [
      <>Najczęściej gra <b>{t.heroes[0] ? heroName(t.heroes[0].heroId) : '—'}</b></>,
      <>Nick zaczyna się na <b>„{t.name.slice(0, 1).toUpperCase()}”</b> i ma {t.name.length} {plural(t.name.length, 'znak', 'znaki', 'znaków')}</>,
    ],
  };

  const heroPool = model.heroes.filter(h => h.picks >= 3);
  const hero: Kind<HeroX> = {
    id: 'bohater', label: 'Bohater', ask: 'Jaki to bohater?', page: 'bohaterowie',
    pool: [...heroPool].sort((a, b) => a.heroId - b.heroId),
    guessable: model.heroes.filter(h => h.picks + h.bans > 0),
    key: h => String(h.heroId), name: h => heroName(h.heroId),
    img: (h, s) => <HeroImg heroId={h.heroId} variant="icon" style={{ width: s, height: s }} />,
    cols: [
      { label: 'Atrybut', tip: 'Siła, zręczność, inteligencja lub uniwersalny' },
      { label: 'Atak', tip: 'Wręcz albo z dystansu' },
      { label: 'Picki', tip: 'Ile razy wybrany w sezonie · żółty: do 20% różnicy' },
      { label: 'Bany', tip: 'Ile razy zbanowany · żółty: do 20% różnicy' },
      { label: '% wygr.', tip: 'Skuteczność w sezonie · żółty: do 5 p.p.' },
      { label: 'Grał nim', tip: 'Kto grał nim najczęściej · żółty: ktoś z tej samej drużyny' },
    ],
    compare: (g, t) => {
      const ga = getHeroData(g.heroId); const ta = getHeroData(t.heroId);
      const gp = topPlayerOf(g); const tp = topPlayerOf(t);
      const attr: Record<string, string> = { str: 'SIŁ', agi: 'ZRĘ', int: 'INT', all: 'UNI' };
      return [
        { m: ga?.primary_attr === ta?.primary_attr ? 'ok' : 'no', node: <span className="text-sm font-bold">{attr[ga?.primary_attr ?? ''] ?? '?'}</span> },
        { m: ga?.attack_type === ta?.attack_type ? 'ok' : 'no', node: <span className="text-sm font-bold">{ga?.attack_type === 'Melee' ? 'Wręcz' : 'Dystans'}</span> },
        { ...num(g.picks, t.picks, Math.max(1, t.picks * 0.2)), node: <span className="text-lg font-bold tabular-nums">{g.picks}</span> },
        { ...num(g.bans, t.bans, Math.max(1, t.bans * 0.2)), node: <span className="text-lg font-bold tabular-nums">{g.bans}</span> },
        { ...num(Math.round(g.wr * 100), Math.round(t.wr * 100), 5), node: <span className="text-lg font-bold tabular-nums">{g.picks ? `${Math.round(g.wr * 100)}%` : '–'}</span> },
        { m: gp && tp && gp.id === tp.id ? 'ok' : gp?.teamId && gp.teamId === tp?.teamId ? 'near' : 'no', node: gp ? <Avatar player={gp} size={30} /> : '–' },
      ];
    },
    hints: t => [
      <>Najczęściej grał nim <b>{topPlayerOf(t)?.name ?? '—'}</b></>,
      <>Nazwa zaczyna się na <b>„{heroName(t.heroId).slice(0, 1)}”</b></>,
    ],
  };

  const teamPool = model.teams.filter(t => t.games.length >= 2);
  const team: Kind<TeamX> = {
    id: 'druzyna', label: 'Drużyna', ask: 'Która to drużyna?', page: 'odciski',
    pool: [...teamPool].sort((a, b) => a.id.localeCompare(b.id)),
    guessable: model.teams.filter(t => t.games.length > 0),
    key: t => t.id, name: t => t.name,
    img: (t, s) => <TeamLogo team={t} size={s} />,
    cols: [
      { label: 'Dywizja', tip: 'Zielony: ta sama dywizja / grupa' },
      { label: 'Elo', tip: 'Miejsce w rankingu Elo · żółty: sąsiednie' },
      { label: 'Wygrane', tip: 'Wygrane gry · żółty: do 2 różnicy' },
      { label: 'Zab./grę', tip: 'Zabójstwa na grę · żółty: do 2 różnicy' },
      { label: 'Czas gry', tip: 'Średni czas gry · żółty: do 2 minut' },
      { label: 'Bohater', tip: 'Ulubiony bohater · żółty: w trójce ulubionych szukanej' },
    ],
    compare: (g, t) => {
      const gr = eloRank.get(g.id) ?? 99; const tr = eloRank.get(t.id) ?? 99;
      const gh = g.heroPicks[0]?.heroId; const th = t.heroPicks.slice(0, 3).map(h => h.heroId);
      const gg = groupOf.get(g.id); const tg = groupOf.get(t.id);
      return [
        { m: gg && gg === tg ? 'ok' : 'no', node: <span className="text-[11px] font-bold leading-tight text-center px-1 line-clamp-2">{groupName(gg)}</span> },
        // Lower rank number = better, so the arrow follows the rank number
        { ...num(gr, tr, 1), node: <span className="text-lg font-bold tabular-nums">#{gr}</span> },
        { ...num(g.wins, t.wins, 2), node: <span className="text-lg font-bold tabular-nums">{g.wins}</span> },
        { ...num(Math.round(g.avg.kills), Math.round(t.avg.kills), 2), node: <span className="text-lg font-bold tabular-nums">{g.avg.kills.toFixed(0)}</span> },
        { ...num(Math.round(g.avg.duration / 60), Math.round(t.avg.duration / 60), 2), node: <span className="text-base font-bold tabular-nums">{fmtClock(g.avg.duration)}</span> },
        { m: gh != null && gh === th[0] ? 'ok' : gh != null && th.includes(gh) ? 'near' : 'no', node: gh != null ? <HeroImg heroId={gh} className="rounded w-full h-full" /> : '–' },
      ];
    },
    hints: t => [
      <>Jej gwiazda: <b>{starOf(t)?.name ?? '—'}</b></>,
      <>Nazwa zaczyna się na <b>„{t.name.slice(0, 1).toUpperCase()}”</b></>,
    ],
  };
  return { gracz: player, bohater: hero, druzyna: team };
}
