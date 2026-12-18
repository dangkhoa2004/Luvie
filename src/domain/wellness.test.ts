import { describe, expect, it } from "vitest";
import {
  checkReminders,
  habitStreak,
  nextOccurrence,
  occurrencesOn,
  routineProgress,
  todaysSchedule,
  waterStreak,
  type Reminder,
} from "./wellness";

function reminder(schedule: Reminder["schedule"], extra: Partial<Reminder> = {}): Reminder {
  return {
    id: "r",
    title: "Drink water",
    kind: "water",
    schedule,
    enabled: true,
    lastFiredAt: null,
    createdAt: new Date(2026, 11, 18, 6, 0).toISOString(),
    ...extra,
  };
}

describe("reminder schedules", () => {
  it("lists interval times inside the window", () => {
    expect(
      occurrencesOn(
        reminder({ kind: "interval", everyMinutes: 120, from: "08:00", to: "13:00" }),
        "2026-12-18",
      ),
    ).toEqual(["08:00", "10:00", "12:00"]);
  });

  it("only uses the chosen weekdays", () => {
    const r = reminder({ kind: "weekdays", days: [1, 3], time: "17:30" });
    expect(occurrencesOn(r, "2026-12-14")).toEqual(["17:30"]); // Monday
    expect(occurrencesOn(r, "2026-12-15")).toEqual([]); // Tuesday
  });

  it("finds the next occurrence, rolling over to tomorrow", () => {
    const r = reminder({ kind: "daily", time: "08:00" });
    expect(nextOccurrence(r, new Date(2026, 11, 18, 9, 0))).toEqual(new Date(2026, 11, 19, 8, 0));
  });
});

describe("checkReminders", () => {
  it("delivers a reminder whose time just passed, once", () => {
    const r = reminder({ kind: "daily", time: "08:00" });
    const now = new Date(2026, 11, 18, 8, 5);
    expect(checkReminders([r], now).due.map((x) => x.id)).toEqual(["r"]);
    const fired = { ...r, lastFiredAt: now.toISOString() };
    expect(checkReminders([fired], new Date(2026, 11, 18, 8, 6)).due).toEqual([]);
  });

  it("skips reminders missed long ago instead of showing them late", () => {
    const r = reminder({ kind: "daily", time: "08:00" });
    const result = checkReminders([r], new Date(2026, 11, 18, 15, 0));
    expect(result.due).toEqual([]);
    expect(result.missed.map((x) => x.id)).toEqual(["r"]);
  });

  it("ignores disabled reminders and reports the next time", () => {
    const off = reminder({ kind: "daily", time: "08:00" }, { enabled: false });
    const on = reminder({ kind: "daily", time: "22:30" }, { id: "skin" });
    const result = checkReminders([off, on], new Date(2026, 11, 18, 12, 0));
    expect(result.due).toEqual([]);
    expect(result.nextAt).toEqual(new Date(2026, 11, 18, 22, 30));
  });

  it("builds today's schedule in time order", () => {
    const items = todaysSchedule(
      [
        reminder({ kind: "daily", time: "23:00" }, { id: "a" }),
        reminder({ kind: "daily", time: "08:00" }, { id: "b" }),
      ],
      new Date(2026, 11, 18, 12, 0),
    );
    expect(items.map((i) => [i.time, i.past])).toEqual([
      ["08:00", true],
      ["23:00", false],
    ]);
  });
});

describe("streaks and routine", () => {
  it("counts water streak without breaking on an unfinished today", () => {
    const water = [
      { id: "1", day: "2026-12-16", ml: 2000, at: "" },
      { id: "2", day: "2026-12-17", ml: 2100, at: "" },
      { id: "3", day: "2026-12-18", ml: 500, at: "" },
    ];
    expect(waterStreak(water, 2000, "2026-12-18")).toBe(2);
  });

  it("counts habit streaks and today's routine", () => {
    const checks = [
      { habitId: "h", day: "2026-12-17" },
      { habitId: "h", day: "2026-12-18" },
    ];
    expect(habitStreak(checks, "h", "2026-12-18")).toBe(2);
    const habits = [
      { id: "h", name: "Skincare", emoji: "", days: [], archived: false, createdAt: "" },
      { id: "x", name: "Gym", emoji: "", days: [1], archived: false, createdAt: "" },
    ];
    // 2026-12-18 is a Friday, so the Monday-only habit is not planned.
    expect(routineProgress(habits, checks, "2026-12-18")).toEqual({ done: 1, total: 1 });
  });
});
