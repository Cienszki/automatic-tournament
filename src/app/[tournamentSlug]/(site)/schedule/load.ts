// What the schedule page reads, kept out of page.tsx so a test can run it. Null means "no such
// public tournament": the page answers not-found.

import { buildSchedule } from '@/features/schedule';
import { getSchedule } from '@/features/schedule/queries';
import { loadShell } from '../../load-shell';

export async function loadSchedulePage(slug: string) {
  const shell = await loadShell(slug);
  if (!shell) return null;
  const { id, name, locale, timeZone, formatPreset: format } = shell;
  return { tournament: { id, name, locale, timeZone }, theme: shell.theme, schedule: buildSchedule(await getSchedule(id), { format, locale, timeZone }) };
}
