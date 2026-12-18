/**
 * Pure helpers for local calendar dates ("YYYY-MM-DD") and local wall-clock times.
 * Date-only values are never converted to UTC midnight; day arithmetic uses UTC-based
 * integer day indices purely as a calendar, which is immune to DST transitions.
 */

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_ONLY = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isDateOnly(value: string): boolean {
  const m = DATE_ONLY.exec(value);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

export function isTimeOnly(value: string): boolean {
  return TIME_ONLY.test(value);
}

/** Days since 1970-01-01 for a calendar date. Pure calendar arithmetic. */
export function dayIndex(date: string): number {
  const m = DATE_ONLY.exec(date);
  if (!m) throw new RangeError(`Invalid date-only value: ${date}`);
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000);
}

export function dateFromIndex(index: number): string {
  const d = new Date(index * 86_400_000);
  const y = d.getUTCFullYear().toString().padStart(4, "0");
  const mo = (d.getUTCMonth() + 1).toString().padStart(2, "0");
  const da = d.getUTCDate().toString().padStart(2, "0");
  return `${y}-${mo}-${da}`;
}

export function addDays(date: string, days: number): string {
  return dateFromIndex(dayIndex(date) + days);
}

/** 0 = Sunday ... 6 = Saturday. */
export function weekdayOf(date: string): number {
  return new Date(dayIndex(date) * 86_400_000).getUTCDay();
}

export function daysInMonth(year: number, monthIndex0: number): number {
  return new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
}

/** Local calendar date for a Date object in the user's time zone. */
export function toLocalDateString(date: Date): string {
  const y = date.getFullYear().toString().padStart(4, "0");
  const mo = (date.getMonth() + 1).toString().padStart(2, "0");
  const da = date.getDate().toString().padStart(2, "0");
  return `${y}-${mo}-${da}`;
}

/**
 * Converts a local date plus optional local time into an absolute instant.
 * Without a time, the deadline is treated as the end of that local day.
 * Non-existent local times (spring-forward gaps) are moved forward by the platform's
 * Date normalisation, which is documented and acceptable for reminders.
 */
export function localDeadlineInstant(dueDate: string, dueTime: string | null): Date {
  const [y, mo, d] = dueDate.split("-").map(Number) as [number, number, number];
  if (dueTime && isTimeOnly(dueTime)) {
    const [hh, mm] = dueTime.split(":").map(Number) as [number, number];
    return new Date(y, mo - 1, d, hh, mm, 0, 0);
  }
  return new Date(y, mo - 1, d, 23, 59, 59, 999);
}

export function diffInCalendarDays(from: string, to: string): number {
  return dayIndex(to) - dayIndex(from);
}

/** "YYYY-MM" of a calendar date. */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** First and last calendar date of a "YYYY-MM" month. */
export function monthRange(month: string): { from: string; to: string } {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const last = daysInMonth(y, m - 1);
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, "0")}` };
}

/** Monday of the week that contains `date`. */
export function startOfWeek(date: string): string {
  const weekday = weekdayOf(date);
  return addDays(date, weekday === 0 ? -6 : 1 - weekday);
}

/** Every date from `from` to `to`, both included. */
export function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  for (let i = dayIndex(from); i <= dayIndex(to); i++) out.push(dateFromIndex(i));
  return out;
}

/** Minutes after midnight of an "HH:mm" time. */
export function minutesOf(time: string): number {
  const [h, m] = time.split(":").map(Number) as [number, number];
  return h * 60 + m;
}

export function timeFromMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** The local instant of a calendar date at a wall-clock time. */
export function localInstant(date: string, time: string): Date {
  const [y, mo, d] = date.split("-").map(Number) as [number, number, number];
  const [hh, mm] = time.split(":").map(Number) as [number, number];
  return new Date(y, mo - 1, d, hh, mm, 0, 0);
}
