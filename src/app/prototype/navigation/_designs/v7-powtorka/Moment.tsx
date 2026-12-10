'use client';

// Start is the moment: the day on the playhead with its matches large, what changed since the day
// before (places in the table, records that fell), and the tournament itself beside it.

import { useTranslations } from 'next-intl';
import React from 'react';
import { useTournament } from '@/context/TournamentContext';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { Pane, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { HeroMedia } from '../../_shared/pieces/HeroMedia';
import { HeroButtons, SocialLinks, Sponsors } from '../../_shared/pieces/links';
import { Countdown, MatchRow } from '../../_shared/pieces/matches';
import { CrestWall } from '../../_shared/pieces/team';
import { dayKey, words } from '../../_shared/season/time';
import { t as shared } from '../../_shared/text';
import type { Axis } from './axis';

export function Moment({ axis }: { axis: Axis }) {
  const t = useTranslations('v7');
  const season = useSeason();
  const { tournament } = useTournament();
  const w = words(season.now, season.zone);
  const today = season.today.filter((m) => m.status !== 'bye');
  const next = !today.length ? season.upcoming.filter((m) => m.at !== null) : [];
  const nextDay = next.length ? dayKey(next[0].at!, season.zone) : null;
  const nextList = next.filter((m) => dayKey(m.at!, season.zone) === nextDay);
  // After the last match: the last day that had matches.
  const lastKey = !today.length && !nextList.length && season.results[0] ? dayKey(season.results[0].end, season.zone) : null;
  const lastList = lastKey ? season.results.filter((m) => dayKey(m.at ?? m.end, season.zone) === lastKey).reverse() : [];
  const key = dayKey(season.now, season.zone);
  const fell = axis.records.filter((r) => r.at <= season.now && dayKey(r.at, season.zone) === key);
  const movers = season.drawn ? season.movers.filter((r) => r.move !== 0).slice(0, 5) : [];
  const closes = words(season.registration.closes, season.zone);
  return (
    <Pane className="overflow-y-auto nav-scroll">
      <div className="site-gutter pt-5 pb-10 grid gap-x-12 gap-y-8 lg:grid-cols-12" style={{ color: 'var(--ink)' }}>
        <div className="lg:col-span-7 min-w-0">
          <h1 data-screen-title tabIndex={-1} className="font-logik-extended-bold uppercase leading-[0.95] text-[clamp(32px,4.6vw,76px)] first-letter:uppercase [overflow-wrap:anywhere]" style={{ color: 'var(--ink-title)' }}>{w.weekdayLong}, {w.dateLong}</h1>
          <p className="mt-2 text-[15px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{w.time}</p>
          {!season.drawn ? (
            <div className="mt-6">
              <p className="text-[16px] tabular-nums">{t('moment.closes', { date: closes.dateLong, time: closes.time })} · <Countdown to={season.registration.closes} className="font-bold" /></p>
              <p className="mt-4 mb-2 text-[14px] font-semibold" style={{ color: 'var(--mark)' }}>{t('moment.signed', { n: season.signedUp.length })}</p>
              <CrestWall maxHeight={240} />
            </div>
          ) : (
            <div className="mt-6">
              {season.champion && (
                <PlaceLink to={season.champion.place} className="group flex items-center gap-4 mb-6">
                  <TeamCrest team={season.champion} size={72} />
                  <span><span className="block text-[14px] font-semibold" style={{ color: 'var(--mark)' }}>{shared('start.champion')}</span><span className="block font-logik-extended-bold uppercase text-[clamp(22px,2.6vw,40px)] leading-tight group-hover:underline underline-offset-4" style={{ color: 'var(--ink-title)' }}>{season.champion.name}</span></span>
                </PlaceLink>
              )}
              <h2 className="text-[15px] font-semibold mb-1" style={{ color: 'var(--mark)' }}>{today.length ? t('moment.today') : nextList.length ? `${t('moment.next')}: ${words(nextList[0].at!, season.zone).weekdayLong} ${words(nextList[0].at!, season.zone).dateLong}` : lastList.length ? `${t('moment.last')}: ${words(lastList[0].at ?? lastList[0].end, season.zone).weekdayLong} ${words(lastList[0].at ?? lastList[0].end, season.zone).dateLong}` : t('moment.nothing')}</h2>
              <div>{(today.length ? today : nextList.length ? nextList : lastList).map((m) => <MatchRow key={m.id} match={m} showDay={false} />)}</div>
            </div>
          )}
          {(movers.length > 0 || fell.length > 0) && (
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              {movers.length > 0 && (
                <section>
                  <h2 className="text-[15px] font-semibold mb-1" style={{ color: 'var(--mark)' }}>{t('moment.changed')}</h2>
                  <ul>{movers.map((r) => (
                    <li key={r.team.id} style={{ borderBottom: '1px solid var(--line)' }}>
                      <PlaceLink to={r.team.place} className="flex items-center gap-2.5 py-2 hover:bg-[var(--wash)]">
                        <TeamCrest team={r.team} size={24} /><span className="flex-1 min-w-0 truncate">{r.team.name}</span>
                        <span className="tabular-nums text-[13px]" style={{ color: r.move > 0 ? 'var(--win)' : 'var(--loss)' }}>{r.move > 0 ? '▲' : '▼'} {t(r.move > 0 ? 'moment.up' : 'moment.down', { n: Math.abs(r.move) })}</span>
                        <b className="w-6 text-right tabular-nums">{r.place}.</b>
                      </PlaceLink>
                    </li>
                  ))}</ul>
                </section>
              )}
              {fell.length > 0 && (
                <section>
                  <h2 className="text-[15px] font-semibold mb-1" style={{ color: 'var(--mark)' }}>{t('moment.records')}</h2>
                  <ul>{fell.map((r, i) => (
                    <li key={i} style={{ borderBottom: '1px solid var(--line)' }}>
                      <PlaceLink to={{ kind: 'stats-page', id: 'rekordy' }} className="flex items-center gap-2.5 py-2 hover:bg-[var(--wash)]">
                        <span aria-hidden className="v7-diamond relative shrink-0" />
                        <span className="flex-1 min-w-0 truncate">{r.label}</span>
                        <PlayerAvatar player={{ name: r.name, avatar: null }} size={20} /><span className="truncate max-w-[40%]">{r.name}</span>
                        <b className="tabular-nums">{Math.round(r.value).toLocaleString('pl-PL')}</b>
                      </PlaceLink>
                    </li>
                  ))}</ul>
                </section>
              )}
            </div>
          )}
        </div>
        <aside className="lg:col-span-5 min-w-0 flex flex-col gap-4">
          <div className="h-[clamp(200px,24vw,420px)] grid"><HeroMedia className="!h-full !max-h-none !aspect-auto" /></div>
          <h2 className="font-logik-extended-bold text-[clamp(20px,1.8vw,32px)] leading-tight [overflow-wrap:anywhere]" style={{ color: 'var(--ink-title)' }}>{tournament?.heroTitle || tournament?.name}</h2>
          {tournament?.description && <p className="text-[15px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>{tournament.description.replace(/\s*Zapisy do [\d.]+\s*$/i, '')}</p>}
          <HeroButtons />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2"><SocialLinks size={22} /><Sponsors height={30} /><PlaceLink to={{ kind: 'rules' }} className="text-[14px] font-semibold hover:underline underline-offset-4">{shared('places.rules')}</PlaceLink></div>
        </aside>
      </div>
    </Pane>
  );
}
