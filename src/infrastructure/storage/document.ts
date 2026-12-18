/**
 * The Luvie data file: one JSON document holding everything the user creates. Photos are separate
 * files in the media folder; the document only stores their names.
 *
 * Dates follow the domain conventions: local "YYYY-MM-DD" for calendar dates, UTC ISO strings
 * for instants.
 */
import { z } from "zod";
import type { UserProfile } from "@/domain/types";
import {
  builtInCategories,
  EXPENSE_KEYS,
  INCOME_KEYS,
  type Budget,
  type MoneyCategory,
  type RecurringRule,
  type SavingGoal,
  type Transaction,
} from "@/domain/money";
import {
  REMINDER_KINDS,
  type Habit,
  type HabitCheck,
  type Reminder,
  type WaterEntry,
} from "@/domain/wellness";
import {
  MEALS,
  RECIPE_TAGS,
  type PlannedMeal,
  type Recipe,
  type ShoppingItem,
} from "@/domain/kitchen";
import {
  OCCASIONS,
  SEASONS,
  WARDROBE_CATEGORIES,
  type Outfit,
  type OutfitPlan,
  type WardrobeItem,
} from "@/domain/closet";
import type { Moment } from "@/domain/moments";

export const DOCUMENT_FORMAT = "luvie";
/** Bump when the shape changes, and add a step to `upgrade()` below. */
export const DOCUMENT_VERSION = 1;

export interface LuvieDocument {
  format: typeof DOCUMENT_FORMAT;
  version: number;
  savedAt: string;
  /** Null until first-run setup is done. */
  profile: UserProfile | null;
  money: {
    categories: MoneyCategory[];
    transactions: Transaction[];
    budgets: Budget[];
    goals: SavingGoal[];
    recurring: RecurringRule[];
  };
  wellness: {
    waterGoalMl: number;
    water: WaterEntry[];
    habits: Habit[];
    habitChecks: HabitCheck[];
    reminders: Reminder[];
  };
  kitchen: {
    recipes: Recipe[];
    mealPlan: PlannedMeal[];
    shopping: ShoppingItem[];
  };
  closet: {
    items: WardrobeItem[];
    outfits: Outfit[];
    plan: OutfitPlan[];
  };
  moments: Moment[];
  /** User preferences by setting name (see AppSettings). */
  settings: Record<string, unknown>;
  /** Internal app state by key. */
  state: Record<string, string>;
}

export function emptyDocument(now: Date = new Date()): LuvieDocument {
  return {
    format: DOCUMENT_FORMAT,
    version: DOCUMENT_VERSION,
    savedAt: now.toISOString(),
    profile: null,
    money: {
      categories: builtInCategories(),
      transactions: [],
      budgets: [],
      goals: [],
      recurring: [],
    },
    wellness: { waterGoalMl: 2000, water: [], habits: [], habitChecks: [], reminders: [] },
    kitchen: { recipes: [], mealPlan: [], shopping: [] },
    closet: { items: [], outfits: [], plan: [] },
    moments: [],
    settings: {},
    state: {},
  };
}

// ---- validation -------------------------------------------------------------------------------

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.string().regex(/^\d{2}:\d{2}$/);
const instant = z.string().min(1);
const id = z.string().min(1);
const amount = z.number().min(0);
const txType = z.enum(["expense", "income"]);
const categoryKey = z.enum([...EXPENSE_KEYS, ...INCOME_KEYS]);

const moneySchema = z.object({
  categories: z.array(
    z.object({
      id,
      key: categoryKey.nullable(),
      name: z.string(),
      emoji: z.string(),
      color: z.string(),
      type: txType,
      archived: z.boolean(),
    }),
  ),
  transactions: z.array(
    z.object({
      id,
      type: txType,
      amount,
      categoryId: id,
      note: z.string(),
      date: day,
      createdAt: instant,
      source: z.object({ kind: z.enum(["recurring", "closet"]), id }).nullable(),
    }),
  ),
  budgets: z.array(z.object({ id, categoryId: id.nullable(), amount })),
  goals: z.array(
    z.object({
      id,
      name: z.string(),
      emoji: z.string(),
      target: amount,
      saved: amount,
      deadline: day.nullable(),
      createdAt: instant,
    }),
  ),
  recurring: z.array(
    z.object({
      id,
      title: z.string(),
      type: txType,
      amount,
      categoryId: id,
      frequency: z.enum(["monthly", "weekly"]),
      day: z.number().int().min(0).max(31),
      startDate: day,
      lastDate: day.nullable(),
      active: z.boolean(),
    }),
  ),
});

const scheduleSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("once"), date: day, time }),
  z.object({ kind: z.literal("daily"), time }),
  z.object({ kind: z.literal("weekdays"), days: z.array(z.number().int().min(0).max(6)), time }),
  z.object({
    kind: z.literal("interval"),
    everyMinutes: z.number().int().min(15),
    from: time,
    to: time,
  }),
]);

const wellnessSchema = z.object({
  waterGoalMl: z.number().int().min(250).max(6000),
  water: z.array(z.object({ id, day, ml: z.number().int().min(1).max(3000), at: instant })),
  habits: z.array(
    z.object({
      id,
      name: z.string(),
      emoji: z.string(),
      days: z.array(z.number().int().min(0).max(6)),
      archived: z.boolean(),
      createdAt: instant,
    }),
  ),
  habitChecks: z.array(z.object({ habitId: id, day })),
  reminders: z.array(
    z.object({
      id,
      title: z.string(),
      kind: z.enum(REMINDER_KINDS),
      schedule: scheduleSchema,
      enabled: z.boolean(),
      lastFiredAt: instant.nullable(),
      createdAt: instant,
    }),
  ),
});

const kitchenSchema = z.object({
  recipes: z.array(
    z.object({
      id,
      name: z.string(),
      emoji: z.string(),
      minutes: z.number().int().min(0).nullable(),
      servings: z.number().int().min(1).nullable(),
      calories: z.number().int().min(0).nullable(),
      ingredients: z.array(z.object({ name: z.string(), amount: z.string() })),
      steps: z.array(z.string()),
      tags: z.array(z.enum(RECIPE_TAGS)),
      favorite: z.boolean(),
      createdAt: instant,
      updatedAt: instant,
    }),
  ),
  mealPlan: z.array(
    z.object({
      id,
      day,
      meal: z.enum(MEALS),
      recipeId: id.nullable(),
      text: z.string().nullable(),
    }),
  ),
  shopping: z.array(
    z.object({
      id,
      name: z.string(),
      amount: z.string(),
      done: z.boolean(),
      recipeId: id.nullable(),
      createdAt: instant,
    }),
  ),
});

const closetSchema = z.object({
  items: z.array(
    z.object({
      id,
      name: z.string(),
      category: z.enum(WARDROBE_CATEGORIES),
      color: z.string(),
      brand: z.string(),
      seasons: z.array(z.enum(SEASONS)),
      tags: z.array(z.string()),
      photo: z.string().nullable(),
      favorite: z.boolean(),
      price: amount.nullable(),
      createdAt: instant,
    }),
  ),
  outfits: z.array(
    z.object({
      id,
      name: z.string(),
      itemIds: z.array(id),
      occasion: z.enum(OCCASIONS),
      favorite: z.boolean(),
      createdAt: instant,
    }),
  ),
  plan: z.array(z.object({ day, outfitId: id })),
});

const momentSchema = z.object({
  id,
  photo: z.string().min(1),
  caption: z.string(),
  mood: z.string().nullable(),
  day,
  outfitId: id.nullable(),
  audience: z.enum(["private", "closeFriends", "selectedFriends"]),
  createdAt: instant,
});

const documentSchema = z.object({
  format: z.literal(DOCUMENT_FORMAT),
  version: z.literal(DOCUMENT_VERSION),
  savedAt: instant,
  profile: z
    .object({ nickname: z.string().min(1), avatar: z.string().nullable(), createdAt: instant })
    .nullable(),
  money: moneySchema,
  wellness: wellnessSchema,
  kitchen: kitchenSchema,
  closet: closetSchema,
  moments: z.array(momentSchema),
  settings: z.record(z.string(), z.unknown()),
  state: z.record(z.string(), z.string()),
});

/** The file exists but cannot be used as it is. It is never overwritten automatically. */
export class DataFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataFileError";
  }
}

/** The file was written by a newer Luvie. Opening it must not risk downgrading it. */
export class NewerDataFileError extends DataFileError {
  constructor(version: number) {
    super(
      `Your data file was saved by a newer version of Luvie (format ${String(version)}). Update Luvie to open it.`,
    );
    this.name = "NewerDataFileError";
  }
}

/** Upgrades older document shapes to DOCUMENT_VERSION. Version 1 is the first format. */
function upgrade(raw: Record<string, unknown>): Record<string, unknown> {
  return raw;
}

export function parseDocument(text: string): LuvieDocument {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new DataFileError("The data file is not valid JSON.");
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new DataFileError("The data file does not contain a Luvie document.");
  }
  const record = raw as Record<string, unknown>;
  if (record.format !== DOCUMENT_FORMAT) {
    throw new DataFileError("The data file does not contain a Luvie document.");
  }
  if (typeof record.version === "number" && record.version > DOCUMENT_VERSION) {
    throw new NewerDataFileError(record.version);
  }
  const result = documentSchema.safeParse(upgrade(record));
  if (!result.success) {
    const issue = result.error.issues[0];
    const where = issue ? issue.path.join(".") : "unknown";
    throw new DataFileError(`The data file is damaged (problem at "${where}").`);
  }
  return result.data;
}

/** Pretty-printed so the file stays readable. */
export function serializeDocument(doc: LuvieDocument): string {
  return `${JSON.stringify(doc, null, 2)}\n`;
}

/** Every media file name the document refers to (used to remove orphaned photos). */
export function referencedMedia(doc: Readonly<LuvieDocument>): string[] {
  const names = [
    doc.profile?.avatar ?? null,
    ...doc.closet.items.map((i) => i.photo),
    ...doc.moments.map((m) => m.photo),
  ];
  return names.filter((n): n is string => n !== null);
}
