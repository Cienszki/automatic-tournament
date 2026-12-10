'use client';

// What an ability's tooltip shows besides its name: the living content of the place it opens.

import { useTranslations } from 'next-intl';
import React from 'react';
import { useMyTeam, useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { TeamCrest } from '../../_shared/pieces/basics';
import { Countdown, MatchLine, MiniTable } from '../../_shared/pieces/matches';
import type { Ability } from './units';

export function Tip({ a }: { a: Ability }) {
  const t = useTranslations('v4');
  const season = useSeason();
  const mine = useMyTeam()?.id;
  switch (a.tip) {
    case 'schedule': {
      const list = [...season.live, ...season.upcoming.filter((m) => m.a && m.b)].slice(0, 4);
      return list.length ? <ul className="grid gap-1.5">{list.map((m) => <li key={m.id}><MatchLine match={m} size={18} className="text-[13px]" /></li>)}</ul> : null;
    }
    case 'table': {
      const table = season.tables[0];
      return table ? <MiniTable table={table} rows={5} around={mine} title={season.tables.length > 1} className="text-[13px]" /> : null;
    }
    case 'teams':
      return (
        <ul className="grid grid-cols-6 gap-1.5">
          {season.teams.slice(0, 18).map((x) => <li key={x.id}><PlaceLink to={x.place} title={x.name} className="block transition-transform hover:scale-110"><TeamCrest team={x} size={30} alt={x.name} /></PlaceLink></li>)}
        </ul>
      );
    case 'ultimate': {
      if (season.registrationOpen) return <p className="text-[13px] tabular-nums">{t('closes')} <Countdown to={season.registration.closes} className="font-bold" /></p>;
      const m = season.liveMatch ?? (season.champion ? null : season.nextMatch);
      if (!m) return null;
      return <div className="grid gap-1"><MatchLine match={m} size={22} className="text-[14px]" />{m.status === 'upcoming' && m.at && <p className="text-[13px] tabular-nums opacity-80">{t('starts')} <Countdown to={m.at} className="font-bold" /></p>}</div>;
    }
    case 'bracket': {
      const open = season.bracket.filter((m) => m.status !== 'done' && m.status !== 'bye').slice(0, 3);
      const list = open.length ? open : season.bracket.filter((m) => m.status === 'done').slice(-2);
      return list.length ? <ul className="grid gap-1.5">{list.map((m) => <li key={m.id}><MatchLine match={m} size={18} className="text-[13px]" /></li>)}</ul> : null;
    }
    default: return null;
  }
}
