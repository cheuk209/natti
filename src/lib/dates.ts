export type DateStr = string; // local calendar date, YYYY-MM-DD

const pad = (n: number) => String(n).padStart(2, '0');

export function formatLocal(d: Date): DateStr {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Device-local today as YYYY-MM-DD. */
export function todayLocal(): DateStr {
  return formatLocal(new Date());
}

/** Parse a YYYY-MM-DD string as a local Date (no UTC shift). */
export function toDate(s: DateStr): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Monday=0 .. Sunday=6. */
export function weekdayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

/** Monday of the ISO week containing the given date string. */
export function isoWeekStart(s: DateStr): DateStr {
  const d = toDate(s);
  d.setDate(d.getDate() - weekdayIndex(d));
  return formatLocal(d);
}

export function addDays(s: DateStr, n: number): DateStr {
  const d = toDate(s);
  d.setDate(d.getDate() + n);
  return formatLocal(d);
}

/** Whole days from a (inclusive) to b (exclusive-ish); b-a. */
export function daysBetween(a: DateStr, b: DateStr): number {
  const ms = toDate(b).getTime() - toDate(a).getTime();
  return Math.round(ms / 86400000);
}

/** Current instant as ISO datetime (local time, no Z suffix). */
export function nowIso(): string {
  const d = new Date();
  return `${formatLocal(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** Current instant as epoch milliseconds. */
export function nowEpochMs(): number {
  return Date.now();
}
