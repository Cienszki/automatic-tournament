'use client';

// Version 3, "Kolejka": the season's rounds or weeks on a line down the left; the page shows the chosen
// one as a single picture, like a film poster: its best player's hero in the middle, the name across it,
// the best team and the record on one side, the most contested hero on the other.

import React, { useMemo } from 'react';
import { ROLE_LABEL } from '@/features/stats/domain/season';
import { useSeason } from '../../context';
import { useNav } from '../../nav';
import { useBox } from '../../pieces/basics';
import { t } from '../../text';
import { Band } from './Band';
import { bestPlayerIn, bestTeamIn, contestsIn, recordIn, type Hub, type Slice } from './data';
import { Big, Crest, Face, Figure, heroName, MARK, MUTED, statsPage, To, usePlaces } from './kit';

const ALL = 'sezon';

/** What the poster shows of a slice; the whole season is its rankings, records and draft. */
function useSubject(hub: Hub, slice: Slice | null) {
  return useMemo(() => {
    if (!slice) {
      const top = hub.leadersByScore[0];
      const team = hub.d.rankings.team;
      const whole = { key: ALL, label: '', short: '', perfs: hub.model.perfs };
      const w = team ? bestTeamIn(whole) : null;
      return top && { player: top.player, value: top.value, line: t('overview.points'), heroId: top.player.heroes.find((h) => h.heroId)?.heroId ?? 0, team: w, record: hub.records[0] ?? null, contest: contestsIn(whole)[0] ?? null, whole };
    }
    const e = bestPlayerIn(slice);
    return e && { player: e.player, value: e.avg, line: e.opp ? `${e.result} ${t('common.vs')} ${e.opp.name}` : t('overview.seriesPoints'), heroId: e.best.heroId, team: bestTeamIn(slice), record: recordIn(hub, slice), contest: contestsIn(slice)[0] ?? null, whole: slice };
  }, [hub, slice]);
}
type Subject = NonNullable<ReturnType<typeof useSubject>>;

function Poster({ s, phone }: { s: Subject; phone?: boolean }) {
  const at = usePlaces();
  const [ref, { w, h }] = useBox<HTMLDivElement>();
  const team = s.team && (
    <To to={at.team(s.team.team)} className="ov-up block" style={{ ['--i' as string]: 2 }}>
      <Crest x={s.team.team} size={phone ? 84 : Math.min(170, h * (h < 560 ? 0.15 : 0.23))} />
      <span className="block mt-3 text-[14px]" style={MUTED}>{t('hub.bestTeam')}</span>
      <Big text={s.team.team.name} max={phone ? 20 : 30} lines={2} className="ov-name" />
      <span className="block text-[16px] tabular-nums"><b className="font-logik-extended-bold text-[22px]">{s.team.value.toFixed(1)}</b> <span className={phone ? 'block' : undefined} style={MUTED}>{phone ? null : '· '}{t('overview.record', { w: s.team.w, l: s.team.l })}</span></span>
    </To>
  );
  const record = s.record && (
    <To to={at.match(s.record.perf.game.matchId)} className="ov-up block" style={{ ['--i' as string]: 3 }}>
      <Big text={s.record.value} max={phone ? 64 : Math.min(h * 0.17, 124)} className="!leading-[0.95]" />
      <span className="block text-[17px] font-bold leading-snug">{s.record.label}</span>
      <span className="flex items-center gap-2.5 mt-1.5"><Face p={s.record.perf.player} size={40} /><span className="ov-name text-[17px] leading-tight">{s.record.perf.player?.name}</span></span>
    </To>
  );
  const contest = s.contest && (
    <To to={statsPage('bohaterowie')} className="block">
      <Big text={`${s.contest.n}×`} max={phone ? 40 : Math.min(h * 0.09, 64)} className="!leading-none" />
      <Big text={heroName(s.contest.heroId)} max={phone ? 18 : 24} className="ov-name" />
      <span className="block text-[14px]" style={MUTED}>{t('overview.inDraft')}</span>
    </To>
  );
  const title = (
    <To to={at.player(s.player)} className="ov-up block">
      <Big text={s.player.name} max={phone ? 64 : Math.min(h * 0.24, 190)} min={22} className="ov-name text-center" style={{ textShadow: '0 4px 40px var(--surface)' }} />
      <span className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 mt-1">
        <Face p={s.player} size={phone ? 72 : Math.min(104, h * 0.14)} />
        <span className="font-logik-extended-bold tabular-nums leading-none" style={{ ...MARK, fontSize: phone ? 54 : Math.min(84, h * 0.12) }}>{s.value.toFixed(1)}</span>
        <span className="text-[16px] leading-snug"><b>{s.player.role ? ROLE_LABEL[s.player.role] : ''}{s.player.team ? `, ${s.player.team.name}` : ''}</b><br /><span style={MUTED}>{s.line}</span></span>
      </span>
    </To>
  );
  if (phone) {
    return (
      <div ref={ref}>
        <div className="ov-side relative -mx-4" style={{ height: 340 }}><Figure heroId={s.heroId} className="ov-melt" /></div>
        <div className="relative -mt-16">{title}</div>
        <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 items-end">{team}{record}{contest && <div className="col-span-2 relative h-[210px]"><div className="absolute inset-y-0 right-0 w-[64%]"><Figure heroId={s.contest!.heroId} w={1080} /></div><div className="absolute left-0 bottom-0 w-[50%]">{contest}</div></div>}</div>
      </div>
    );
  }
  return (
    <div ref={ref} className="relative flex-1 min-h-0">
      {h > 0 && (
        <>
          <div aria-hidden className="absolute" style={{ left: '14%', right: '14%', top: '-4%', height: '86%', background: 'radial-gradient(closest-side, var(--accent-wash), transparent)' }} />
          {s.contest && <div className="ov-fade absolute" style={{ right: 0, width: '29%', top: '4%', height: '52%', ['--i' as string]: 4 }}><Figure heroId={s.contest.heroId} w={1080} className="ov-shade" /></div>}
          <div className="ov-side absolute" style={{ left: '21%', width: '56%', top: '-1%', height: '86%' }}><Figure heroId={s.heroId} w={1080} wide={1.15} className="ov-melt ov-shade" /></div>
          <div className="absolute left-0 top-[3%] flex flex-col" style={{ width: '22%', gap: Math.min(56, h * 0.055) }}>{team}{record}</div>
          <div className="absolute text-right" style={{ right: 0, top: '59%', width: '20%' }}>{contest}</div>
          <div className="absolute" style={{ bottom: '1%', left: '20%', right: '20%' }}>{title}</div>
        </>
      )}
    </div>
  );
}

/** The season as a line: the whole of it first, then every round or week. */
function Line({ hub, on, pick, phone }: { hub: Hub; on: string; pick: (key: string) => void; phone?: boolean }) {
  const items = [{ key: ALL, label: t('overview.season') }, ...hub.slices.map((s) => ({ key: s.key, label: s.label }))];
  return (
    <nav aria-label={t('overview.season')} className={phone ? 'ov-line ov-line-phone nav-noscroll' : 'ov-line'}>
      {items.map((x) => <button key={x.key} type="button" aria-pressed={x.key === on} onClick={() => pick(x.key)}><i aria-hidden /><span>{x.label}</span></button>)}
    </nav>
  );
}

export function Kolejka({ hub, wide, h }: { hub: Hub; wide: boolean; h: number }) {
  const nav = useNav();
  const season = useSeason();
  const asked = nav.query('kolejka');
  const slice = hub.slices.find((s) => s.key === asked) ?? null;
  const on = slice?.key ?? ALL;
  const pick = (key: string) => nav.setQuery({ kolejka: key === ALL ? null : key });
  const s = useSubject(hub, slice);
  if (!s) return null;
  const label = slice ? slice.label : undefined;
  if (!wide) return <div className="flex flex-col gap-10 pt-3"><Line hub={hub} on={on} pick={pick} phone /><Poster key={on} s={s} phone /><Band hub={hub} slice={slice ?? undefined} label={label} show={slice ? ['climb', 'upset'] : ['record', 'climb', 'ban']} phone /></div>;
  return (
    <>
      <div className="flex-1 min-h-0 flex gap-8 pt-4 pb-3"><Line hub={hub} on={on} pick={pick} /><Poster key={`${season.world.slug}${on}`} s={s} /></div>
      <Band hub={hub} slice={slice ?? undefined} label={label} show={slice ? ['climb', 'upset'] : ['record', 'climb', 'ban']} low={h < 800} />
    </>
  );
}
