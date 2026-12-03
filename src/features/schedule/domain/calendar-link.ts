// A link that adds a match to the visitor's Google Calendar. Pure.

const HOURS = 2;
/** `20260205T170000Z`: a moment, whatever the visitor's zone. */
const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');

export function googleCalendarUrl(title: string, at: number): string {
  const query = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${stamp(at)}/${stamp(at + HOURS * 3_600_000)}` });
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}
