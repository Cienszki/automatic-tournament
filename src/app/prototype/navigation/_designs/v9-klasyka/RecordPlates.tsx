'use client';

// Ostatnie rekordy on Start (data: startRecords.ts): the newest records side by side, each a plate of open type over
// the art of its hero: what the record is, the value, who holds it (a player with the picture and team,
// or a team with its crest), the match it came from, and the record it beat. The plate opens the match.

import { useTranslations } from 'next-intl';
import React from 'react';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { HeroWide, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { words } from '../../_shared/season/time';
import { startRecords, type StartRecord } from './startRecords';
import './start.css';

function Holder({ r }: { r: StartRecord }) {
  const h = r.holder;
  if (h.kind === 'team') {
    return (
      <span className="v9-rec-holder">
        <TeamCrest team={h.team} size={34} />
        <span className="min-w-0 font-logik-extended-bold uppercase text-[15px] leading-tight" style={{ color: 'var(--ink-heading)' }}>{h.name}</span>
      </span>
    );
  }
  return (
    <span className="v9-rec-holder">
      <PlayerAvatar player={{ name: h.name, avatar: h.avatar }} size={34} />
      <span className="min-w-0">
        <span className="block font-semibold text-[15px] leading-tight" style={{ color: 'var(--ink-heading)' }}>{h.name}</span>
        {h.team && <span className="flex items-center gap-1.5 mt-0.5 text-[12.5px]" style={{ color: 'var(--ink-muted)' }}><TeamCrest team={h.team} size={14} />{h.team.name}</span>}
      </span>
    </span>
  );
}

function Plate({ r }: { r: StartRecord }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const when = words(r.at, season.zone);
  const body = (
    <>
      <span aria-hidden className="v9-rec-art"><HeroWide heroId={r.heroId} width="100%" /></span>
      <span className="v9-rec-body">
        <span className="v9-rec-label">{r.label}</span>
        <span className="v9-rec-value font-logik-extended-bold tabular-nums">{r.text}</span>
        <Holder r={r} />
        <span className="v9-rec-match">
          {r.opponent && <><span>{t('start.recordVs')}</span><TeamCrest team={r.opponent} size={16} /><span className="v9-rec-opp">{r.opponent.name}</span><span aria-hidden>·</span></>}
          <span className="whitespace-nowrap">{when.dateLong}</span>
        </span>
        {r.beaten && <span className="v9-rec-beaten">{t('start.recordBeat', { value: r.beaten.text, name: r.beaten.holder })}</span>}
      </span>
    </>
  );
  return <li className="min-w-0">{r.match ? <PlaceLink to={r.match.place} className="v9-rec group">{body}</PlaceLink> : <div className="v9-rec">{body}</div>}</li>;
}

export function Records() {
  const t = useTranslations('v9');
  const season = useSeason();
  const list = startRecords(season, 3);
  if (!list.length) return null;
  return (
    <section className="v9-block min-w-0" aria-labelledby="v9-records-title">
      <PlaceLink id="v9-records-title" to={{ kind: 'stats-page', id: 'rekordy' }} className="v9-kicker font-logik-extended-bold block pb-2 mb-5 hover:underline underline-offset-4" style={{ borderBottom: '1px solid var(--line)' }}>{t('start.records')}</PlaceLink>
      <ul className="v9-recs">{list.map((r) => <Plate key={r.key} r={r} />)}</ul>
    </section>
  );
}
