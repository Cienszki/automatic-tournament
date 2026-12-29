// How long until a match starts, in the browser: whole days or hours in words, a ticking clock on
// its last day. Pure; `words` is Intl's own ("za 3 dni"), so it needs no messages.

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const two = (n: number) => String(n).padStart(2, '0');

/** `clock`: "5:12:33", to be put into "za {time}"; `words`: ready to show. Null once it has started. */
export function untilStart(at: number, now: number, locale: string): { kind: 'words' | 'clock'; text: string } | null {
  const left = at - now;
  if (left <= 0) return null;
  if (left >= DAY) {
    const days = left >= 1.5 * DAY;
    return { kind: 'words', text: new Intl.RelativeTimeFormat(locale).format(Math.round(left / (days ? DAY : HOUR)), days ? 'day' : 'hour') };
  }
  const s = Math.floor(left / 1000);
  const [h, m] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60)];
  return { kind: 'clock', text: h ? `${h}:${two(m)}:${two(s % 60)}` : `${two(m)}:${two(s % 60)}` };
}
