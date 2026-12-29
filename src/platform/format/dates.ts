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
  /** "środa" */
  weekdayLong: { weekday: 'long' },
  /** "5 lut" */
  day: { day: 'numeric', month: 'short' },
  /** "5 lutego" */
  dayLong: { day: 'numeric', month: 'long' },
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

const keys = new Map<string, Intl.DateTimeFormat>();

/** `2026-06-14`: the calendar day of a moment in a time zone, usable as a key and in an address. */
export function dayKey(date: Date | string | number, timeZone: string): string {
  let f = keys.get(timeZone);
  if (!f) keys.set(timeZone, (f = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone })));
  return f.format(new Date(date));
}

/** "28 maja": Polish has no short form of May, and the one Intl gives is in the wrong case ("28 maj"). */
export function formatDay(date: Date | string | number, length: 'short' | 'long', context: DateContext): string {
  const text = formatDate(date, length === 'short' ? 'day' : 'dayLong', context);
  return context.locale.startsWith('pl') ? text.replace(/ maj$/, ' maja') : text;
}

/**
 * The days from one to another: "22–26 cze", "29 cze – 3 lip", "22 cze". Intl's own range leaves out
 * the spaces between two months, which reads as "cze–3".
 */
export function formatDays(from: Date | string | number, to: Date | string | number, length: 'short' | 'long', context: DateContext): string {
  const [a, b] = [dayKey(from, context.timeZone), dayKey(to, context.timeZone)];
  if (a === b) return formatDay(from, length, context);
  if (a.slice(0, 7) !== b.slice(0, 7)) return `${formatDay(from, length, context)} – ${formatDay(to, length, context)}`;
  const range = formatDateRange(from, to, length === 'short' ? 'day' : 'dayLong', context);
  return context.locale.startsWith('pl') ? range.replace(/ maj$/, ' maja') : range;
}
