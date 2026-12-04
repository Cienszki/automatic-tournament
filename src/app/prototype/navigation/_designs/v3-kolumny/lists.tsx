'use client';

// The narrow shapes of two columns: Drużyny and Statystyki as indexes, filterable, whose rows open
// the next column. Wide, the same columns show the real screens.

import { useTranslations } from 'next-intl';
import React, { useMemo } from 'react';
import { GROUP_LABEL, PAGES, pageTitle, type PageGroup } from '@/components/stats-hub/catalog';
import { useMyTeam, useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import type { Place } from '../../_shared/places';
import type { Team } from '../../_shared/season/world';
import { Form, TeamCrest } from '../../_shared/pieces/basics';
import { leadersOf, recordOf } from '../../_shared/season/numbers';
import { fold } from '../../_shared/season/slugs';
import { t as shared } from '../../_shared/text';
import { eloOf } from '../../_shared/screens/PrepScreen';

const has = (text: string, filter: string) => !filter || fold(text).includes(fold(filter));

export function TeamsList({ filter }: { filter: string }) {
  const t = useTranslations('v3');
  const season = useSeason();
  const mine = useMyTeam()?.id;
  const grouped = (season.has.groups || season.has.divisions) && season.tables.length > 1;
  const blocks: { name: string | null; teams: Team[] }[] = grouped ? season.tables.map((x) => ({ name: x.group.name, teams: x.rows.map((r) => r.team) })) : [{ name: null, teams: season.teams }];
  const shown = blocks.map((b) => ({ ...b, teams: b.teams.filter((x) => has(`${x.name} ${x.tag ?? ''}`, filter)) })).filter((b) => b.teams.length);
  return (
    <div className="pb-6">
      {shown.map((b) => (
        <section key={b.name ?? 'all'}>
          {b.name && <h3 className="kol-group px-4 pt-4 pb-1 text-[12px]">{b.name}</h3>}
          <ul>
            {b.teams.map((x) => {
              const row = season.tableOf(x.id)?.rows.find((r) => r.team.id === x.id);
              const rec = season.recordOfTeam(x.id);
              return (
                <li key={x.id}>
                  <PlaceLink to={x.place} className="kol-row flex items-center gap-3 px-4 min-h-[52px]" data-mine={x.id === mine || undefined}>
                    <TeamCrest team={x} size={30} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14.5px] font-semibold leading-tight [overflow-wrap:anywhere]">{x.name}</span>
                      {row && row.form.length > 0 ? <Form results={row.form.slice(0, 5)} className="mt-1" /> : x.players.length > 0 && <span className="block text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>{shared('common.players', { n: x.players.length })}</span>}
                    </span>
                    {rec.w + rec.l + rec.d > 0 && <span className="font-logik-extended-bold tabular-nums text-[14px]" style={{ color: 'var(--ink-heading)' }}>{rec.d ? `${rec.w}–${rec.d}–${rec.l}` : `${rec.w}–${rec.l}`}</span>}
                  </PlaceLink>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {!shown.length && <p className="px-4 py-6 text-[13px]" style={{ color: 'var(--ink-muted)' }}>{t('nothing')}</p>}
    </div>
  );
}

/** A number that lives on a stats page's row, where one says something on its own. */
function useStatLines(): Record<string, string> {
  const season = useSeason();
  return useMemo(() => {
    if (!season.hasStats) return {};
    const out: Record<string, string> = {};
    const kills = recordOf(season, 'kills');
    if (kills) out.rekordy = `${kills.text} · ${kills.name}`;
    const lead = leadersOf(season, 'score', 1)[0];
    if (lead) out.liderzy = `${lead.value.toFixed(1)} · ${lead.name}`;
    const elo = [...season.teams].sort((a, b) => eloOf(season, b.id) - eloOf(season, a.id))[0];
    if (elo) out.elo = `${Math.round(eloOf(season, elo.id))} · ${elo.name}`;
    const hero = [...season.model.heroes].sort((a, b) => b.picks - a.picks)[0];
    if (hero) out.bohaterowie = `${hero.picks}×`;
    return out;
  }, [season]);
}

const ORDER: PageGroup[] = ['main', 'play', 'players', 'teams', 'heroes', 'records'];

export function StatsList({ filter }: { filter: string }) {
  const t = useTranslations('v3');
  const season = useSeason();
  const lines = useStatLines();
  const pages = PAGES.filter((p) => has(pageTitle(p, season.format), filter));
  const extra = ([{ place: { kind: 'prep' }, title: shared('places.prep') }, { place: { kind: 'stats-advanced' }, title: shared('places.statsAdvanced') }] as { place: Place; title: string }[]).filter((x) => has(x.title, filter));
  return (
    <div className="pb-6">
      {extra.length > 0 && (
        <ul className="pt-1">
          {extra.map((x) => <li key={x.place.kind}><PlaceLink to={x.place} className="kol-row flex items-center px-4 min-h-[44px] text-[14.5px] font-semibold">{x.title}</PlaceLink></li>)}
        </ul>
      )}
      {ORDER.map((g) => {
        const list = pages.filter((p) => p.group === g);
        if (!list.length) return null;
        return (
          <section key={g}>
            <h3 className="kol-group px-4 pt-4 pb-1 text-[12px]">{GROUP_LABEL[g]}</h3>
            <ul>
              {list.map((p) => (
                <li key={p.id}>
                  <PlaceLink to={{ kind: 'stats-page', id: p.id }} className="kol-row flex items-center gap-3 px-4 min-h-[40px]">
                    <p.icon className="kol-ico w-4 h-4 shrink-0" />
                    <span className="flex-1 min-w-0 truncate text-[14px] font-semibold">{pageTitle(p, season.format)}</span>
                    {lines[p.id] && <span className="max-w-[45%] truncate text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{lines[p.id]}</span>}
                  </PlaceLink>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {!pages.length && !extra.length && <p className="px-4 py-6 text-[13px]" style={{ color: 'var(--ink-muted)' }}>{t('nothing')}</p>}
    </div>
  );
}
