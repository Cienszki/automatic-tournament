// What Start reads, kept out of page.tsx so a test can run it: the cached rows of the schedule, the
// tables, the teams, the statistics, the prizes and the picks, put together once per render. Null means
// "no such public tournament": the page answers not-found.

import 'server-only';
import { getTranslations } from 'next-intl/server';
import { cache } from 'react';
import type { RaceLine } from '@/features/content';
import { getPrizeRace, getPrizesPlace } from '@/features/content/queries';
import { buildStart, memberTeam, phaseOf, type LineWords, type MemberTeam, type PrizeLine } from '@/features/start';
import { getWinnerPicks } from '@/features/start/queries';
import { getCachedDataset } from '@/features/stats/queries';
import { nameWidths, type TournamentShellRow } from '@/features/tournaments';
import { formatMoney } from '@/platform/format';
import { loadTables } from './(tables)/load';
import { loadSeason } from './teams/load';

const NO_PICKS = { total: 0, byTeam: {} };

async function lineWords({ locale, theme }: TournamentShellRow): Promise<LineWords> {
  const [t, r] = await Promise.all([getTranslations({ locale, namespace: 'schedule' }), getTranslations({ locale, namespace: 'rounds' })]);
  return { t, r, walkover: t('walkover'), fit: (name) => nameWidths(theme, 'name', name.toUpperCase()).two };
}

/** The one or two prizes of a tournament that has no page for them. */
function prizeLines(lines: readonly RaceLine[], locale: string): PrizeLine[] {
  return lines.map((line) => ({
    id: line.key,
    title: line.rule?.kind === 'place' ? (line.rule.from === line.rule.to ? `${line.rule.from}` : `${line.rule.from}–${line.rule.to}`) : line.title,
    cash: line.items.every((x) => x.money !== null),
    items: line.items.flatMap((x) => {
      const name = x.money ? formatMoney(x.money.amount, x.money.currency, locale) : x.name;
      return name ? [{ name, quantity: x.quantity ?? 1, image: x.imageUrl }] : [];
    }),
    team: line.now.kind === 'won' ? line.now.teams[0]?.id ?? null : null,
  }));
}

const loadParts = cache(async (slug: string) => {
  // One after the other: both read the schedule, and on a cold cache two at once would read it twice.
  const season = await loadSeason(slug);
  const tables = await loadTables(slug);
  return season && tables && { ...season, view: tables.view };
});

export const loadStart = cache(async (slug: string) => {
  const parts = await loadParts(slug);
  if (!parts) return null;
  const { shell } = parts;
  const [picks, place, words] = await Promise.all([
    shell.features.pickem.enabled ? getWinnerPicks(shell.id) : NO_PICKS, getPrizesPlace(shell), lineWords(shell),
  ]);
  const lines = place === 'start' ? prizeLines(await getPrizeRace(shell.id, getCachedDataset), shell.locale) : [];
  return { shell, page: buildStart({ ...parts, picks, prizes: { lines, page: place === 'page' } }, words) };
});

/** A member's own part, asked for once the browser knows whose team it is; null for a team that is not in this tournament. */
export async function loadMember(slug: string, teamId: string): Promise<MemberTeam | null> {
  const parts = await loadParts(slug);
  if (!parts?.season.teamById.has(teamId)) return null;
  const { shell, season, view } = parts;
  return memberTeam(season, view, await lineWords(shell), shell.theme, { id: teamId, stage: phaseOf(parts) === 'stage' });
}
