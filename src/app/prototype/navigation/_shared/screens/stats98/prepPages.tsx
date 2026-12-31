'use client';

// Przygotowanie do meczu: a briefing to read (and copy) and a draft table to play with (WP-98).

import { Check, Copy, RotateCcw, Undo2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { TeamX } from '@/features/stats/domain/model';
import { ROLES, winProb } from '@/features/stats/domain/season';
import { useMyTeam, useSeason } from '../../context';
import { useNav } from '../../nav';
import { HeroWide, PlayerAvatar } from '../../pieces/basics';
import { draftOf } from './heroPages';
import { Big, Crest, Crests, H, HeroIcon, heroName, MARK, Muted, MUTED, Page, pct, ROLE_LABEL, showAvg, Stand, To, topHero, usePlaces, useHub, useTeamColor, Versus, wins, type Hub, type S } from './parts';

type Pair = { pair?: [string, string] };

/** The two teams: from the address, else the visitor's next match, else the season's next. */
function useTeams(hub: Hub, pair?: [string, string]) {
  const season = useSeason();
  const nav = useNav();
  const mine = useMyTeam();
  const own = mine ? season.nextOf(mine.id) : season.nextMatch;
  const known = (id: string | null | undefined) => (id ? hub.model.teamById.get(id) : undefined);
  const played = (x: string | null) => !!known(x)?.games.length;
  const next = [own, ...season.matches.filter((m) => m.status !== 'bye' && m.a && m.b)].find((m) => m && m.a && m.b && (m === own ? !!mine : played(m.a) && played(m.b) && !season.h2h(m.a, m.b).length)) ?? own;
  let [a, b] = pair ? pair.map((x) => known(season.team(x)?.id)) : [known(next?.a), known(next?.b)];
  if (!pair && mine && b?.id === mine.id) [a, b] = [b, a];
  a ??= known(mine?.id) ?? hub.elo[0]?.team;
  if (!b || b === a) b = hub.elo.find((x) => x.team !== a)?.team;
  const go = (x: string, y: string) => { const [p, q] = [season.team(x), season.team(y)]; if (p && q && p !== q) nav.go({ kind: 'prep', pair: [p.slug, q.slug] }); };
  return { a, b, go };
}
const eloOfTeam = (hub: Hub, x: TeamX) => hub.elo.find((e) => e.team.id === x.id)?.rating ?? 1500;
/** What is worth taking from a team: heroes it picks often and wins with. */
const dangers = (x: TeamX) => x.heroPicks.filter((h) => h.heroId).map((h) => ({ ...h, power: h.games * ((h.wins + 1) / (h.games + 2)) + 0.4 * h.wins })).sort((p, q) => q.power - p.power);

function Picker({ a, b, go, w }: { w: number; a: TeamX; b: TeamX; go: (x: string, y: string) => void }) {
  const season = useSeason();
  const wide = w >= 1500;
  const all = useHub().model.teams.filter((x) => season.team(x.id));
  return <div className="pt-3 flex flex-wrap justify-between gap-x-10 gap-y-2"><Crests teams={all} size={wide || w < 1024 ? 30 : 22} on={a.id} off={b.id} pick={(id) => go(id, b.id)} className="!gap-x-2 max-w-full" /><Crests teams={all} size={wide || w < 1024 ? 30 : 22} on={b.id} off={a.id} pick={(id) => go(a.id, id)} className="!gap-x-2 max-w-full" /></div>;
}

/** 2: what the captain should know, in the order it is needed: chances, bans, lanes, habits. */
export function PrepOdprawa({ pair }: Pair) { return <Page>{(s, hub) => <Briefing s={s} hub={hub} pair={pair} />}</Page>; }
function Briefing({ s, hub, pair }: { s: S; hub: Hub } & Pair) {
  const at = usePlaces();
  const season = useSeason();
  const color = useTeamColor();
  const { a, b, go } = useTeams(hub, pair);
  const [copied, setCopied] = useState(false);
  if (!a || !b) return null;
  const p = winProb(eloOfTeam(hub, a), eloOfTeam(hub, b));
  const bans = dangers(b).slice(0, 5).map((h) => ({ heroId: h.heroId, text: wins(h.wins, h.games - h.wins) }));
  const ours = dangers(a).slice(0, 5);
  const [ca, cb] = [color(a.id), color(b.id)];
  // The rosters come from the tournament, so a team before its first game has its players and what they play in public.
  const five = (x: TeamX) => ROLES.map((r) => { const q = season.team(x.id)?.players.find((z) => z.role === r && !z.substitute); if (!q) return undefined; const st = hub.model.playerById.get(q.id); const own = (st?.heroes ?? []).filter((h) => h.heroId).map((h) => ({ heroId: h.heroId, text: wins(h.wins, h.games - h.wins), n: h.games })); return { q, st, role: r, heroes: own.length ? own : q.recentHeroes.map(([heroId, n]) => ({ heroId, text: `${n}`, n })) }; });
  const [fa, fb] = [five(a), five(b)];
  if (!bans.length) bans.push(...fb.flatMap((l) => (l?.heroes[0] ? [{ ...l.heroes[0] }] : [])));
  const min = (v: number | null) => (v ? `${Math.round(v / 60)} min` : '–');
  const habits: [string, string, string, number][] = [
    ['Zabójstwa na grę', a.avg.kills.toFixed(1), b.avg.kills.toFixed(1), a.avg.kills / (a.avg.kills + b.avg.kills || 1)],
    ['Długość gry', min(a.avg.duration), min(b.avg.duration), a.avg.duration / (a.avg.duration + b.avg.duration || 1)],
    ['Wardy na grę', a.avg.wards.toFixed(0), b.avg.wards.toFixed(0), a.avg.wards / (a.avg.wards + b.avg.wards || 1)],
    ['Wygrane jako Radiant', wins(a.radiant.wins, a.radiant.games - a.radiant.wins), wins(b.radiant.wins, b.radiant.games - b.radiant.wins), 0.5],
    ['Wygrane jako Dire', wins(a.dire.wins, a.dire.games - a.dire.wins), wins(b.dire.wins, b.dire.games - b.dire.wins), 0.5],
  ];
  const copy = async () => {
    const text = [`${a.name} – ${b.name} (szanse ${pct(p)} : ${pct(1 - p)})`, `Banujemy: ${bans.map((h) => `${heroName(h.heroId)} ${h.text}`).join(', ')}`, `Nasze najlepsze: ${ours.map((h) => heroName(h.heroId)).join(', ')}`, ...fb.flatMap((q) => (q ? [`${ROLE_LABEL[q.role]}: ${q.q.name} – ${q.heroes.slice(0, 3).map((h) => `${heroName(h.heroId)} ${h.text}`).join(', ')}`] : []))].join('\n');
    try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { /* the clipboard is blocked */ }
  };
  const bandH = s.phone ? 0 : s.low ? 150 : Math.min(240, s.h * 0.25);
  const laneH = s.phone ? 0 : (s.h - bandH - 172) / 5;
  const team = (x: TeamX, right?: boolean) => <To to={at.team(x)} className="min-w-0 flex items-center gap-4 flex-1" style={{ flexDirection: right ? 'row-reverse' : 'row', textAlign: right ? 'right' : 'left' }}><Crest x={x} size={s.phone ? 56 : 96} /><span className="flex-1 min-w-0"><Big text={x.name} max={s.phone ? 22 : 42} min={11} className="ov-name" /><Muted>{wins(x.wins, x.losses)} w grach</Muted></span></To>;
  const lane = (q: (typeof fa)[number], right?: boolean) => !q ? <span className="flex-1" /> : (
    <div className="flex-1 min-w-0 flex items-center gap-4" style={{ flexDirection: right ? 'row-reverse' : 'row', textAlign: right ? 'right' : 'left' }}>
      <PlayerAvatar player={q.q} size={s.phone ? 40 : Math.min(64, laneH - 14)} />
      <To to={q.q.place} className="flex-1 min-w-0"><Big text={q.q.name} max={20} min={9} className="ov-name" /><Muted className="block text-[13px]">{q.st?.agg.score.avg != null ? `${showAvg('score', q.st.agg.score.avg)} pkt` : ' '}</Muted></To>
      {!s.phone && <span className="flex gap-2" style={{ flexDirection: right ? 'row-reverse' : 'row' }}>{q.heroes.slice(0, s.w < 1450 ? 2 : 3).map((h) => <span key={h.heroId} title={heroName(h.heroId)} className="text-center text-[13px] tabular-nums"><HeroWide heroId={h.heroId} width={Math.min(74, (laneH - 26) * 1.78)} />{h.text}</span>)}</span>}
    </div>);
  return (
    <>
      <Picker w={s.w} a={a} b={b} go={go} />
      <div key={`${a.id}${b.id}`} className={s.phone ? 'mt-5 flex flex-col gap-8' : 'flex-1 min-h-0 flex flex-col mt-3'}>
        <div className={s.phone ? '' : 'flex items-center'} style={{ height: bandH || undefined }}>
          <div className="w-full"><div className="flex items-center gap-6">{team(a)}{!s.phone && <span className="font-logik-extended-bold tabular-nums whitespace-nowrap" style={{ fontSize: 54 }}>{pct(p)} <span style={MUTED}>:</span> {pct(1 - p)}</span>}{team(b, true)}</div>
            <div className="mt-4"><Versus a={p} h={8} ca={ca} cb={cb} /></div>{s.phone && <div className="flex justify-between mt-1 font-bold"><span>{pct(p)}</span><span>{pct(1 - p)}</span></div>}</div>
        </div>
        <div className={s.phone ? 'flex flex-col gap-8' : 'flex-1 min-h-0 grid gap-x-14'} style={s.phone ? undefined : { gridTemplateColumns: 'minmax(0, 1fr) 31%' }}>
          <ol>{ROLES.map((r, i) => <li key={r} className="sx-li flex items-center gap-4" style={{ height: laneH || 64 }}>{lane(fa[i])}<span className="text-center text-[13px] shrink-0" style={{ ...MUTED, width: s.phone ? 52 : 96 }}>{ROLE_LABEL[r]}</span>{lane(fb[i], true)}</li>)}</ol>
          <div className="min-w-0 flex flex-col justify-between">
            <div><div className="flex items-baseline justify-between"><H className="!text-[20px]">Co zbanować</H><button type="button" className="sx-quiet" onClick={copy}>{copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}{copied ? 'Skopiowano' : 'Kopiuj ściągę'}</button></div>
              <ol>{bans.slice(0, s.low ? 3 : 5).map((h) => { const who = fb.flatMap((l) => (l ? l.heroes.filter((z) => z.heroId === h.heroId).map((z) => ({ q: l.q, n: z.n })) : [])).sort((m, n) => n.n - m.n)[0]?.q; return <li key={h.heroId} className="sx-li flex items-center gap-3 h-[48px]"><HeroWide heroId={h.heroId} width={70} /><span className="flex-1 min-w-0"><Big text={heroName(h.heroId)} max={17} min={9} style={{ color: 'var(--ink)' }} /><Muted className="block text-[13px]">{who?.name}</Muted></span><b className="font-logik-extended-bold tabular-nums text-[20px]" style={MARK}>{h.text}</b></li>; })}</ol></div>
            <div className={s.phone ? 'mt-8' : ''}>{a.games.length > 0 && b.games.length > 0 && habits.slice(0, s.low ? 3 : 5).map(([label, x, y, share]) => <div key={label} className="py-[7px]"><div className="flex justify-between text-[14px] tabular-nums"><b>{x}</b><Muted>{label}</Muted><b>{y}</b></div>{share !== 0.5 && <div className="mt-1"><Versus a={share} h={4} ca={ca} cb={cb} /></div>}</div>)}</div>
          </div>
        </div>
      </div>
    </>
  );
}

/** 3: the draft itself: click heroes step by step, the table tells what the teams' season says. */
export function PrepStol({ pair }: Pair) { return <Page>{(s, hub) => <Table s={s} hub={hub} pair={pair} />}</Page>; }
interface St { pick: boolean; first: boolean }
/** Captains Mode, used only when the season has no stored drafts to read the order from. */
const DEFAULT_ORDER: St[] = [...'aabbabb', ...''].map((c) => ({ pick: false, first: c === 'a' })).concat([...'ab'].map((c) => ({ pick: true, first: c === 'a' })), [...'aab'].map((c) => ({ pick: false, first: c === 'a' })), [...'baabba'].map((c) => ({ pick: true, first: c === 'a' })), [...'abab'].map((c) => ({ pick: false, first: c === 'a' })), [...'ab'].map((c) => ({ pick: true, first: c === 'a' })));
function Table({ s, hub, pair }: { s: S; hub: Hub } & Pair) {
  const color = useTeamColor();
  const { a, b, go } = useTeams(hub, pair);
  const [log, setLog] = useState<number[]>([]);
  const [q, setQ] = useState('');
  const [weStart, setWeStart] = useState(true);
  const order = useMemo((): St[] => { const st = draftOf(hub.model).steps; return st.filter((x) => x.pick).length === 10 ? st : DEFAULT_ORDER; }, [hub]);
  if (!a || !b) return null;
  const sideOf = (x: St) => (x.first === weStart ? a : b);
  const now = order[log.length];
  const team = now && sideOf(now);
  const rival = team === a ? b : a;
  const used = new Set(log);
  const recordOf = (x: TeamX, h: number) => x.heroPicks.find((z) => z.heroId === h);
  const meta = hub.model.heroes.filter((h) => !used.has(h.heroId));
  const tips = (now ? dangers(now.pick ? team! : rival).filter((h) => !used.has(h.heroId)).slice(0, 5) : []);
  const pool = meta.filter((h) => heroName(h.heroId).toLowerCase().includes(q.toLowerCase())).sort((x, y) => y.contest - x.contest).slice(0, s.phone ? 40 : 200);
  const take = (h: number) => { if (now && !used.has(h)) { setLog([...log, h]); setQ(''); } };
  const chosen = (x: TeamX, pick: boolean) => order.flatMap((z, i) => (z.pick === pick && sideOf(z) === x ? [{ i, h: log[i] }] : []));
  const stageH = s.phone ? 120 : s.h * (s.low ? 0.25 : 0.36);
  const side = (x: TeamX, right?: boolean) => (
    <div className="min-w-0">
      <div className="flex items-center gap-3" style={{ flexDirection: right ? 'row-reverse' : 'row', textAlign: right ? 'right' : 'left' }}><Crest x={x} size={44} /><span className="flex-1 min-w-0"><Big text={x.name} max={24} min={10} style={{ color: team === x ? 'var(--mark)' : 'var(--ink-title)' }} /></span></div>
      <div className="flex gap-1 mt-2" style={{ justifyContent: right ? 'flex-end' : 'flex-start' }}>{chosen(x, false).map(({ i, h }) => <span key={i} className="block" style={{ width: s.phone ? 22 : 50, height: s.phone ? 14 : 28, background: 'var(--wash)', borderBottom: `2px solid ${i === log.length ? 'var(--mark)' : 'var(--line-strong)'}` }}>{h && <HeroWide heroId={h} width="100%" style={{ height: '100%', aspectRatio: 'auto', filter: 'grayscale(1)', opacity: 0.7 }} />}</span>)}</div>
      <div className="flex mt-3 gap-1">{chosen(x, true).map(({ i, h }) => { const u = h ? recordOf(x, h) : undefined; return <span key={i} className="flex-1 min-w-0 text-center"><span className="block relative" style={{ height: stageH, borderBottom: `3px solid ${i === log.length ? 'var(--mark)' : color(x.id)}`, background: i === log.length ? 'linear-gradient(0deg, var(--accent-wash), transparent 70%)' : undefined }}>{h ? <Stand heroId={h} w="100%" h="100%" wide={1.3} melt /> : null}</span><span className="block mt-1.5 h-[18px]">{h ? <Big text={heroName(h)} max={13} min={7} style={{ color: 'var(--ink)' }} /> : null}</span><Muted className="text-[13px] tabular-nums">{h ? (u ? wins(u.wins, u.games - u.wins) : '0:0') : ' '}</Muted></span>; })}</div>
    </div>);
  const cw = s.phone ? 58 : 74;
  return (
    <>
      <Picker w={s.w} a={a} b={b} go={(x, y) => { setLog([]); go(x, y); }} />
      <div className="mt-4 grid grid-cols-2" style={{ gap: s.phone ? 16 : 56 }}>{side(a)}{side(b, true)}</div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2 mt-3">
        <span className="min-w-0" style={{ width: s.phone ? '100%' : 330 }}><Big text={now ? `${now.pick ? 'Wybiera' : 'Banuje'} ${team!.name}` : 'Draft gotowy'} max={22} min={12} /></span>
        {tips.length > 0 && <span className="flex items-center gap-2"><Muted>{now.pick ? 'Ich najlepsi' : 'Mocne strony rywala'}</Muted>{tips.map((h) => <button key={h.heroId} type="button" title={`${heroName(h.heroId)} ${wins(h.wins, h.games - h.wins)}`} onClick={() => take(h.heroId)}><HeroIcon heroId={h.heroId} size={34} /></button>)}</span>}
        <span className="ml-auto flex gap-6">{!log.length && <button type="button" className="sx-quiet" onClick={() => setWeStart(!weStart)}>Zaczyna {weStart ? a.name : b.name}</button>}<button type="button" className="sx-quiet" disabled={!log.length} onClick={() => setLog(log.slice(0, -1))}><Undo2 className="w-4 h-4" />Cofnij</button><button type="button" className="sx-quiet" disabled={!log.length} onClick={() => setLog([])}><RotateCcw className="w-4 h-4" />Od nowa</button></span>
      </div>
      <input className="sx-field !h-[42px] !text-[17px]" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && pool[0]) take(pool[0].heroId); }} placeholder="Szukaj bohatera" aria-label="Szukaj bohatera" spellCheck={false} />
      <div className={s.phone ? 'flex flex-wrap gap-1 mt-3' : 'flex-1 min-h-0 overflow-y-auto nav-scroll mt-3 mb-3 flex flex-wrap content-start gap-1'}>{pool.map((h) => { const mine = team && recordOf(team, h.heroId); return <button key={h.heroId} type="button" disabled={!now} title={heroName(h.heroId)} onClick={() => take(h.heroId)} className="relative hover:brightness-125 outline-offset-1" style={{ width: cw, height: cw * 0.5625, opacity: mine ? 1 : 0.62 }}><HeroWide heroId={h.heroId} width={cw} />{mine && <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: color(team!.id) }} />}</button>; })}</div>
    </>
  );
}
export { topHero };
