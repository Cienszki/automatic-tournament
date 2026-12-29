// What Terminarz and the match window read, kept out of the pages so a test can run it. Null means
// "no such public tournament": the page answers not-found.

import 'server-only';
import { cache } from 'react';
import { buildView, seasonCalendar } from '@/features/schedule';
import { getSchedule } from '@/features/schedule/queries';
import { tournamentHref } from '@/features/tournaments';
import { loadShell } from '../../load-shell';

/** Read once however many of the layout, the page and its metadata ask while one page renders. */
export const loadSchedule = cache(async (slug: string) => {
  const shell = await loadShell(slug);
  if (!shell) return null;
  const rows = await getSchedule(shell.id);
  const { locale, timeZone, theme, name, formatPreset: format, settings, presentation } = shell;
  const view = buildView(rows, {
    format, captainsSchedule: settings.scheduling.method === 'captain', locale, timeZone, theme, name,
    base: tournamentHref(shell), streamUrl: presentation.links.twitch ?? null,
  });
  const calendar = view.steps.length ? null : seasonCalendar({
    status: shell.status, registrationClosesAt: settings.registration.closesAt ?? null, startsAt: shell.startsAt, endsAt: shell.endsAt,
    stages: rows.stages, groups: rows.groups.length, teams: rows.teams.filter((t) => t.status !== 'rejected' && t.status !== 'banned').length,
  });
  return { shell, view, calendar };
});
