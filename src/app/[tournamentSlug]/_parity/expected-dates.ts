// Test helper: what a date and a time must read as in Poland, written out without
// the code under test (a page that formatted in UTC would otherwise agree with itself).

const WEEKDAYS = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const MONTHS = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];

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

export function shownDate(at: number): string {
  const d = inPoland(at);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export function shownTime(at: number): string {
  return inPoland(at).toISOString().slice(11, 16);
}
