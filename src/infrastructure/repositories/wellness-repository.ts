import { isDateOnly, isTimeOnly, minutesOf, toLocalDateString } from "@/domain/calendar-date";
import { newId, NotFoundError, requireText, ValidationError } from "@/domain/errors";
import type {
  Habit,
  HabitCheck,
  Reminder,
  ReminderKind,
  ReminderSchedule,
  WaterEntry,
} from "@/domain/wellness";
import type { DataStore } from "../storage/data-store";

export interface WellnessSnapshot {
  waterGoalMl: number;
  water: WaterEntry[];
  habits: Habit[];
  habitChecks: HabitCheck[];
  reminders: Reminder[];
}

export interface ReminderInput {
  title: string;
  kind: ReminderKind;
  schedule: ReminderSchedule;
}

function requireTime(time: string): void {
  if (!isTimeOnly(time)) throw new ValidationError("Enter a valid time.");
}

export function validateSchedule(schedule: ReminderSchedule): ReminderSchedule {
  switch (schedule.kind) {
    case "once":
      if (!isDateOnly(schedule.date)) throw new ValidationError("Pick a date.");
      requireTime(schedule.time);
      return schedule;
    case "daily":
      requireTime(schedule.time);
      return schedule;
    case "weekdays": {
      requireTime(schedule.time);
      const days = [...new Set(schedule.days)].filter((d) => d >= 0 && d <= 6).sort();
      if (days.length === 0) throw new ValidationError("Pick at least one weekday.");
      return { ...schedule, days };
    }
    case "interval":
      requireTime(schedule.from);
      requireTime(schedule.to);
      if (minutesOf(schedule.to) <= minutesOf(schedule.from)) {
        throw new ValidationError("The end time must be after the start time.");
      }
      return { ...schedule, everyMinutes: Math.max(15, Math.round(schedule.everyMinutes)) };
  }
}

export class WellnessRepository {
  constructor(
    private readonly store: DataStore,
    private readonly now: () => Date,
  ) {}

  snapshot(): Promise<WellnessSnapshot> {
    return Promise.resolve(this.store.read((doc) => structuredClone(doc.wellness)));
  }

  /** Enabled reminders, read synchronously by the scheduler. */
  reminders(): Reminder[] {
    return this.store.read((doc) => structuredClone(doc.wellness.reminders));
  }

  async addWater(ml: number): Promise<void> {
    if (!Number.isInteger(ml) || ml < 1 || ml > 3000)
      throw new ValidationError("Enter an amount above 0.");
    const now = this.now();
    await this.store.mutate((doc) => {
      doc.wellness.water.push({
        id: newId(),
        day: toLocalDateString(now),
        ml,
        at: now.toISOString(),
      });
    });
  }

  /** Removes today's most recent water entry (an accidental tap). */
  async undoWater(): Promise<void> {
    const today = toLocalDateString(this.now());
    await this.store.mutate((doc) => {
      const entries = doc.wellness.water;
      for (let i = entries.length - 1; i >= 0; i--) {
        if (entries[i]?.day === today) {
          entries.splice(i, 1);
          return;
        }
      }
    });
  }

  async setWaterGoal(ml: number): Promise<void> {
    if (!Number.isInteger(ml) || ml < 250 || ml > 6000)
      throw new ValidationError("Enter an amount above 0.");
    await this.store.mutate((doc) => {
      doc.wellness.waterGoalMl = ml;
    });
  }

  async addHabit(input: { name: string; emoji: string; days: number[] }): Promise<string> {
    const name = requireText(input.name, "Give it a name.", 40);
    return this.store.mutate((doc) => {
      const habit: Habit = {
        id: newId(),
        name,
        emoji: input.emoji || "🌸",
        days: [...new Set(input.days)].sort(),
        archived: false,
        createdAt: this.now().toISOString(),
      };
      doc.wellness.habits.push(habit);
      return habit.id;
    });
  }

  async archiveHabit(id: string): Promise<void> {
    await this.store.mutate((doc) => {
      const habit = doc.wellness.habits.find((h) => h.id === id);
      if (!habit) throw new NotFoundError("That item no longer exists.");
      habit.archived = true;
    });
  }

  async toggleHabit(habitId: string, day: string, done: boolean): Promise<void> {
    await this.store.mutate((doc) => {
      const checks = doc.wellness.habitChecks;
      const has = checks.some((c) => c.habitId === habitId && c.day === day);
      if (done && !has) checks.push({ habitId, day });
      if (!done && has) {
        doc.wellness.habitChecks = checks.filter((c) => !(c.habitId === habitId && c.day === day));
      }
    });
  }

  async addReminder(input: ReminderInput): Promise<string> {
    const title = requireText(input.title, "Give it a name.", 60);
    const schedule = validateSchedule(input.schedule);
    return this.store.mutate((doc) => {
      const reminder: Reminder = {
        id: newId(),
        title,
        kind: input.kind,
        schedule,
        enabled: true,
        lastFiredAt: null,
        createdAt: this.now().toISOString(),
      };
      doc.wellness.reminders.push(reminder);
      return reminder.id;
    });
  }

  async updateReminder(id: string, input: ReminderInput): Promise<void> {
    const title = requireText(input.title, "Give it a name.", 60);
    const schedule = validateSchedule(input.schedule);
    await this.store.mutate((doc) => {
      const reminder = doc.wellness.reminders.find((r) => r.id === id);
      if (!reminder) throw new NotFoundError("That item no longer exists.");
      reminder.title = title;
      reminder.kind = input.kind;
      reminder.schedule = schedule;
      // A new schedule starts counting from now: earlier times are not delivered late.
      reminder.lastFiredAt = this.now().toISOString();
    });
  }

  async setReminderEnabled(id: string, enabled: boolean): Promise<void> {
    await this.store.mutate((doc) => {
      const reminder = doc.wellness.reminders.find((r) => r.id === id);
      if (!reminder) throw new NotFoundError("That item no longer exists.");
      reminder.enabled = enabled;
      if (enabled) reminder.lastFiredAt = this.now().toISOString();
    });
  }

  async deleteReminder(id: string): Promise<void> {
    await this.store.mutate((doc) => {
      doc.wellness.reminders = doc.wellness.reminders.filter((r) => r.id !== id);
    });
  }

  /** Records that these reminders were delivered (or skipped) at `at`. */
  async markFired(ids: readonly string[], at: Date): Promise<void> {
    if (ids.length === 0) return;
    await this.store.mutate((doc) => {
      for (const r of doc.wellness.reminders)
        if (ids.includes(r.id)) r.lastFiredAt = at.toISOString();
    });
  }
}
