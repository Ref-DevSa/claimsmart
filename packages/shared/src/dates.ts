// Calendar dates as "YYYY-MM-DD" strings, in South African time.
// Incident dates are calendar days ("it happened on 18 Nov"), not moments in time,
// so comparing strings avoids time-zone surprises around midnight.

const SA_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Johannesburg",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Today's date in South Africa, e.g. "2026-12-01". */
export function todayInSouthAfrica(now: Date = new Date()): string {
  return SA_DATE.format(now);
}

/** A stored Date (UTC midnight) as "YYYY-MM-DD". */
export function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (both "YYYY-MM-DD"). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** "2026-03-01" → "01 Mar 2026", as shown on the screens. */
export function formatDate(date: string): string {
  const [year, month, day] = date.split("-");
  return `${day} ${MONTHS[Number(month) - 1]} ${year}`;
}
