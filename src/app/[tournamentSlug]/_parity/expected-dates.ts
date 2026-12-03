// Test helper: what a date, a time and a column of days must read as in Poland, written out without
// the code under test (a page that formatted in UTC would otherwise agree with itself).

const WEEKDAYS = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const MONTHS = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];

/** Poland's clock: an hour ahead of UTC, two from the last Sunday of March to that of October, at 01:00 UTC. */
function inPoland(at: number): Date {
  const year = new Date(at).getUTCFullYear();
  const lastSunday = (month: number) => {
    const last = new Date(Date.UTC(year, month + 1, 0, 1));
    return last.getTime() - last.getUTCDay() * 86_400_000;
  };
  const summer = at >= lastSunday(2) && at < lastSunday(9);
  return new Date(at + (summer ? 2 : 1) * 3_600_000);
}

const dayMonth = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;

export function shownDate(at: number): string {
  const d = inPoland(at);
  return `${WEEKDAYS[d.getUTCDay()]}, ${dayMonth(d)}`;
}

export function shownTime(at: number): string {
  return inPoland(at).toISOString().slice(11, 16);
}

export function calendarLabel(from: number, to: number): string {
  const [a, b] = [inPoland(from), inPoland(to)];
  if (dayMonth(a) === dayMonth(b)) return dayMonth(a);
  return a.getUTCMonth() === b.getUTCMonth() ? `${a.getUTCDate()}–${dayMonth(b)}` : `${dayMonth(a)}–${dayMonth(b)}`;
}
