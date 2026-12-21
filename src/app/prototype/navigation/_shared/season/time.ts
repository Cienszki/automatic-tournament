// Dates as words, in the tournament's time zone, so the server and the browser agree.

const LOCALE = 'pl-PL';
const cache = new Map<string, Intl.DateTimeFormat>();
const fmt = (zone: string, options: Intl.DateTimeFormatOptions) => {
  const key = zone + JSON.stringify(options);
  let f = cache.get(key);
  if (!f) { f = new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: zone }); cache.set(key, f); }
  return f;
};

/** `2026-06-14`: the calendar day, usable as a key and in an address. */
export function dayKey(at: number, zone: string): string {
  const p = Object.fromEntries(fmt(zone, { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

export interface Words {
  /** 20:30 */
  time: string;
  /** śr. */
  weekday: string;
  /** środa */
  weekdayLong: string;
  /** 14.06 */
  date: string;
  /** 14 czerwca */
  dateLong: string;
  /** 14 cze */
  dateShort: string;
  /** czerwiec 2026 */
  month: string;
  day: number;
}

export function words(at: number, zone: string): Words {
  const f = (o: Intl.DateTimeFormatOptions) => fmt(zone, o).format(at);
  return {
    time: f({ hour: '2-digit', minute: '2-digit' }), weekday: f({ weekday: 'short' }).replace('.', ''), weekdayLong: f({ weekday: 'long' }),
    date: f({ day: '2-digit', month: '2-digit' }), dateLong: f({ day: 'numeric', month: 'long' }), dateShort: f({ day: 'numeric', month: 'short' }).replace(/ maj$/, ' maja'), // "28 maj" reads as bad Polish; May has no shorter form
    month: f({ month: 'long', year: 'numeric' }), day: Number(f({ day: 'numeric' })),
  };
}

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
