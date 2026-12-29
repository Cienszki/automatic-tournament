// Dates and times as words, through Intl, in a tournament's language and time zone (CONVENTIONS.md
// section 14). Server components format and send the words, so that a page's HTML and the browser
// never disagree; client code formats only what it shows after a click.

export interface DateContext {
  /** The tournament's language (`tournaments.locale`). */
  locale: string;
  /** The tournament's time zone (`tournaments.time_zone`). */
  timeZone: string;
}

const STYLES = {
  /** "środa, 5 lut" */
  weekday: { weekday: 'long', day: 'numeric', month: 'short' },
  /** "śr." */
  weekdayShort: { weekday: 'short' },
  /** "5 lut" */
  day: { day: 'numeric', month: 'short' },
  /** "05.02" */
  dayNumeric: { day: '2-digit', month: '2-digit' },
  /** "18:00" */
  time: { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
  /** "5 lutego 2026, 18:00" */
  full: { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

export type DateStyle = keyof typeof STYLES;

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(style: DateStyle, { locale, timeZone }: DateContext): Intl.DateTimeFormat {
  const key = `${style}|${locale}|${timeZone}`;
  let f = formatters.get(key);
  if (!f) formatters.set(key, (f = new Intl.DateTimeFormat(locale, { ...STYLES[style], timeZone })));
  return f;
}

export function formatDate(date: Date | string | number, style: DateStyle, context: DateContext): string {
  return formatter(style, context).format(new Date(date));
}

/** "5–8 lut", or "5 lut" when both are the same day. */
export function formatDateRange(from: Date | string | number, to: Date | string | number, style: DateStyle, context: DateContext): string {
  return formatter(style, context).formatRange(new Date(from), new Date(to));
}
