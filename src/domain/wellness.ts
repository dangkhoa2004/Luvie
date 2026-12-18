/**
 * Wellness: everyday self-care habits, water and reminders. Lifestyle tracking only: nothing here
 * diagnoses, recommends medication or presents estimates as medical facts.
 */
import {
  addDays,
  eachDay,
  localInstant,
  minutesOf,
  timeFromMinutes,
  toLocalDateString,
  weekdayOf,
} from "./calendar-date";

export const REMINDER_KINDS = [
  "water",
  "meal",
  "exercise",
  "stretch",
  "sleep",
  "vitamins",
  "skincare",
  "custom",
] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];

export type ReminderSchedule =
  | { kind: "once"; date: string; time: string }
  | { kind: "daily"; time: string }
  /** Weekdays 0 = Sunday ... 6 = Saturday. */
  | { kind: "weekdays"; days: number[]; time: string }
  /** Every `everyMinutes` from `from` until `to` (inclusive), every day. */
  | { kind: "interval"; everyMinutes: number; from: string; to: string };

export interface Reminder {
  id: string;
  title: string;
  kind: ReminderKind;
  schedule: ReminderSchedule;
  enabled: boolean;
  /** The occurrence that was last delivered (or skipped). Null until the first one. */
  lastFiredAt: string | null;
  createdAt: string;
}

/** Times ("HH:mm") at which a reminder occurs on a calendar date, in order. */
export function occurrencesOn(reminder: Reminder, date: string): string[] {
  const s = reminder.schedule;
  switch (s.kind) {
    case "once":
      return s.date === date ? [s.time] : [];
    case "daily":
      return [s.time];
    case "weekdays":
      return s.days.includes(weekdayOf(date)) ? [s.time] : [];
    case "interval": {
      const out: string[] = [];
      const step = Math.max(15, s.everyMinutes);
      for (let m = minutesOf(s.from); m <= minutesOf(s.to); m += step) out.push(timeFromMinutes(m));
      return out;
    }
  }
}

/** The first occurrence strictly after `after`, looking at most 8 days ahead. */
export function nextOccurrence(reminder: Reminder, after: Date): Date | null {
  const start = toLocalDateString(after);
  for (const date of eachDay(start, addDays(start, 8))) {
    for (const time of occurrencesOn(reminder, date)) {
      const at = localInstant(date, time);
      if (at.getTime() > after.getTime()) return at;
    }
  }
  return null;
}

/** Reminders whose time passed longer ago than this are not shown late; they are just skipped. */
export const LATE_LIMIT_MS = 60 * 60 * 1000;

export interface ReminderCheck {
  /** Deliver now. */
  due: Reminder[];
  /** Missed while Luvie was closed: mark as handled without a notification. */
  missed: Reminder[];
  /** Earliest upcoming occurrence, for the scheduler's timer. */
  nextAt: Date | null;
}

/**
 * Which reminders to deliver at `now`. Each reminder fires at most once per check, so a reminder
 * that was missed several times while the app was closed produces one notification, not a burst.
 */
export function checkReminders(reminders: readonly Reminder[], now: Date): ReminderCheck {
  const result: ReminderCheck = { due: [], missed: [], nextAt: null };
  for (const r of reminders) {
    if (!r.enabled) continue;
    const base = new Date(r.lastFiredAt ?? r.createdAt);
    const next = nextOccurrence(r, base);
    if (next && next.getTime() <= now.getTime()) {
      if (now.getTime() - next.getTime() > LATE_LIMIT_MS) result.missed.push(r);
      else result.due.push(r);
    }
    const upcoming = nextOccurrence(r, now);
    if (upcoming && (!result.nextAt || upcoming < result.nextAt)) result.nextAt = upcoming;
  }
  return result;
}

export interface TodayItem {
  reminderId: string;
  title: string;
  kind: ReminderKind;
  time: string;
  /** The time has passed today. */
  past: boolean;
}

/** Today's reminder times for Home, in time order. Interval reminders show their next time only. */
export function todaysSchedule(reminders: readonly Reminder[], now: Date): TodayItem[] {
  const today = toLocalDateString(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const items: TodayItem[] = [];
  for (const r of reminders) {
    if (!r.enabled) continue;
    const times = occurrencesOn(r, today);
    if (times.length === 0) continue;
    const shown =
      r.schedule.kind === "interval"
        ? [times.find((t) => minutesOf(t) >= nowMinutes) ?? times[times.length - 1] ?? ""]
        : times;
    for (const time of shown) {
      items.push({
        reminderId: r.id,
        title: r.title,
        kind: r.kind,
        time,
        past: minutesOf(time) < nowMinutes,
      });
    }
  }
  return items.sort((a, b) => a.time.localeCompare(b.time));
}

// ---- Water ------------------------------------------------------------------------------------

export interface WaterEntry {
  id: string;
  day: string;
  ml: number;
  at: string;
}

export function waterOn(entries: readonly WaterEntry[], day: string): number {
  return entries.reduce((sum, e) => (e.day === day ? sum + e.ml : sum), 0);
}

/**
 * Days in a row that reached the goal, counting back from today. Today only counts once it is
 * reached; an unfinished today does not break the streak (the day is not over).
 */
export function waterStreak(entries: readonly WaterEntry[], goalMl: number, today: string): number {
  const totals = new Map<string, number>();
  for (const e of entries) totals.set(e.day, (totals.get(e.day) ?? 0) + e.ml);
  let day = (totals.get(today) ?? 0) >= goalMl ? today : addDays(today, -1);
  let streak = 0;
  while ((totals.get(day) ?? 0) >= goalMl) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

// ---- Habits / routines ------------------------------------------------------------------------

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  /** Weekdays the habit is planned for; empty means every day. */
  days: number[];
  archived: boolean;
  createdAt: string;
}

export interface HabitCheck {
  habitId: string;
  day: string;
}

export function habitsFor(habits: readonly Habit[], day: string): Habit[] {
  const weekday = weekdayOf(day);
  return habits.filter((h) => !h.archived && (h.days.length === 0 || h.days.includes(weekday)));
}

export function routineProgress(
  habits: readonly Habit[],
  checks: readonly HabitCheck[],
  day: string,
): { done: number; total: number } {
  const planned = habitsFor(habits, day);
  const doneIds = new Set(checks.filter((c) => c.day === day).map((c) => c.habitId));
  return { done: planned.filter((h) => doneIds.has(h.id)).length, total: planned.length };
}

/** Days in a row (back from today) on which a habit was done; today counts once it is done. */
export function habitStreak(checks: readonly HabitCheck[], habitId: string, today: string): number {
  const days = new Set(checks.filter((c) => c.habitId === habitId).map((c) => c.day));
  let day = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}
