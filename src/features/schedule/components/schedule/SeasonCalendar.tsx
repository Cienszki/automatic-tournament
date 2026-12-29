// Terminarz before the draw: the season's calendar instead of an empty page (domain/calendar.ts).

import { useTranslations } from 'next-intl';
import { formatDay, type DateContext } from '@/platform/format';
import type { CalendarEntry } from '../../domain/calendar';
import { timeWords, weekday } from '../../domain/words';

/** What an entry says: when it is, its name, and a short fact about it. */
function useEntry(entry: CalendarEntry, dates: DateContext): { when: string | null; title: string; detail: string | null } {
  const t = useTranslations('schedule');
  const day = (at: number) => `${weekday(at, dates)} ${formatDay(at, 'short', dates)}`;
  if (entry.kind === 'registration') {
    return { title: t('calendar.registration'), when: entry.closes === null ? null : `${day(entry.closes)}, ${timeWords(entry.closes, dates)}`, detail: t('calendar.signedUp', { n: entry.teams }) };
  }
  if (entry.kind === 'draw') return { title: t('calendar.draw'), when: null, detail: entry.swiss ? t('calendar.pairs') : entry.groups > 1 ? t('calendar.split', { n: entry.groups }) : null };
  const facts = [entry.rounds ? t('calendar.rounds', { n: entry.rounds }) : null, entry.groups ? t('calendar.groups', { n: entry.groups }) : null, t('bestOf', { n: entry.bestOf })];
  const when = [entry.from === null ? null : t('calendar.from', { date: day(entry.from) }), entry.until === null ? null : t('calendar.until', { date: day(entry.until) })];
  return { title: entry.name, when: when.filter(Boolean).join(' ') || null, detail: facts.filter(Boolean).join(' · ') };
}

function Entry({ entry, dates }: { entry: CalendarEntry; dates: DateContext }) {
  const t = useTranslations('schedule');
  const { when, title, detail } = useEntry(entry, dates);
  return (
    <li className="cal-row" data-state={entry.state}>
      <span className="cal-when">{when}</span>
      <span aria-hidden className="cal-mark" />
      <span className="cal-what">
        <span className="cal-name font-logik-extended-bold">{title}{entry.state === 'now' && <span className="cal-now">{t('calendar.now')}</span>}</span>
        {detail && <span className="cal-detail">{detail}</span>}
      </span>
    </li>
  );
}

export function SeasonCalendar({ entries, dates }: { entries: readonly CalendarEntry[]; dates: DateContext }) {
  const t = useTranslations('schedule');
  return (
    <div className="sch sch-calendar">
      <h1 data-screen-title tabIndex={-1} className="cal-title font-logik-extended-bold">{t('calendar.title')}</h1>
      <p className="cal-note">{t('calendar.note')}</p>
      <ol className="cal">{entries.map((e) => <Entry key={e.id} entry={e} dates={dates} />)}</ol>
    </div>
  );
}
