/**
 * Money: approachable personal spending, not accounting. Amounts are positive numbers in the
 * user's currency; `type` says whether money came in or went out. Dates are local "YYYY-MM-DD".
 */
import {
  addDays,
  daysInMonth,
  dayIndex,
  diffInCalendarDays,
  eachDay,
  monthOf,
  monthRange,
  startOfWeek,
  weekdayOf,
} from "./calendar-date";

export type TxType = "expense" | "income";

/** Built-in category keys. Their names are translated; custom categories carry their own name. */
export const EXPENSE_KEYS = [
  "food",
  "shopping",
  "fashion",
  "beauty",
  "transport",
  "entertainment",
  "education",
  "health",
  "subscriptions",
  "other",
] as const;
export const INCOME_KEYS = ["salary", "allowance", "gift", "otherIncome"] as const;
export type CategoryKey = (typeof EXPENSE_KEYS)[number] | (typeof INCOME_KEYS)[number];

export interface MoneyCategory {
  id: string;
  /** Set for built-in categories (translated name); null for the user's own. */
  key: CategoryKey | null;
  name: string;
  emoji: string;
  color: string;
  type: TxType;
  archived: boolean;
}

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  categoryId: string;
  note: string;
  date: string;
  createdAt: string;
  /** Where an automatic entry came from: a recurring rule or a wardrobe purchase. */
  source: { kind: "recurring" | "closet"; id: string } | null;
}

/** A monthly budget, overall (categoryId null) or for one category. Applies to every month. */
export interface Budget {
  id: string;
  categoryId: string | null;
  amount: number;
}

export interface SavingGoal {
  id: string;
  name: string;
  emoji: string;
  target: number;
  saved: number;
  deadline: string | null;
  createdAt: string;
}

export type RecurringFrequency = "monthly" | "weekly";

export interface RecurringRule {
  id: string;
  title: string;
  type: TxType;
  amount: number;
  categoryId: string;
  frequency: RecurringFrequency;
  /** Day of month (1-31) for monthly rules, weekday (0 = Sunday) for weekly ones. */
  day: number;
  startDate: string;
  /** Last date an entry was created for; null before the first one. */
  lastDate: string | null;
  active: boolean;
}

const BUILT_IN: readonly [CategoryKey, string, string, TxType][] = [
  ["food", "🍓", "#ff7aa8", "expense"],
  ["shopping", "🛍️", "#c77dff", "expense"],
  ["fashion", "👗", "#ff5fb8", "expense"],
  ["beauty", "💄", "#ff8fab", "expense"],
  ["transport", "🚌", "#7ab8ff", "expense"],
  ["entertainment", "🎀", "#ffb347", "expense"],
  ["education", "📚", "#8fd6bc", "expense"],
  ["health", "🌿", "#6fd3a5", "expense"],
  ["subscriptions", "💿", "#9d8cff", "expense"],
  ["other", "✨", "#b9a7c9", "expense"],
  ["salary", "💼", "#6fd3a5", "income"],
  ["allowance", "💌", "#ff9fcf", "income"],
  ["gift", "🎁", "#ffb3d9", "income"],
  ["otherIncome", "🌟", "#d4b5ff", "income"],
];

export function builtInCategories(): MoneyCategory[] {
  return BUILT_IN.map(([key, emoji, color, type]) => ({
    id: `cat-${key}`,
    key,
    name: key,
    emoji,
    color,
    type,
    archived: false,
  }));
}

export interface Totals {
  income: number;
  expense: number;
  /** Spending per category id. */
  byCategory: Map<string, number>;
}

/** Totals for transactions dated from `from` to `to`, both included. */
export function totalsBetween(txs: readonly Transaction[], from: string, to: string): Totals {
  const totals: Totals = { income: 0, expense: 0, byCategory: new Map() };
  for (const tx of txs) {
    if (tx.date < from || tx.date > to) continue;
    if (tx.type === "income") {
      totals.income += tx.amount;
    } else {
      totals.expense += tx.amount;
      totals.byCategory.set(tx.categoryId, (totals.byCategory.get(tx.categoryId) ?? 0) + tx.amount);
    }
  }
  return totals;
}

export function monthTotals(txs: readonly Transaction[], month: string): Totals {
  const { from, to } = monthRange(month);
  return totalsBetween(txs, from, to);
}

export interface BudgetStatus {
  budget: Budget;
  spent: number;
  remaining: number;
  /** spent / amount; above 1 means over budget. */
  ratio: number;
}

export function budgetStatuses(
  budgets: readonly Budget[],
  txs: readonly Transaction[],
  month: string,
): BudgetStatus[] {
  const totals = monthTotals(txs, month);
  return budgets.map((budget) => {
    const spent =
      budget.categoryId === null ? totals.expense : (totals.byCategory.get(budget.categoryId) ?? 0);
    return {
      budget,
      spent,
      remaining: budget.amount - spent,
      ratio: budget.amount > 0 ? spent / budget.amount : 0,
    };
  });
}

/**
 * What can still be spent today to stay inside the overall monthly budget: the money left at the
 * start of today, shared evenly over the days left in the month (today included).
 */
export function dailyAllowance(
  overall: Budget | undefined,
  txs: readonly Transaction[],
  today: string,
): { allowance: number; spentToday: number } | null {
  if (!overall) return null;
  const month = monthOf(today);
  const { from } = monthRange(month);
  const before = totalsBetween(txs, from, addDays(today, -1)).expense;
  const spentToday = totalsBetween(txs, today, today).expense;
  const [y, m] = month.split("-").map(Number) as [number, number];
  const daysLeft = daysInMonth(y, m - 1) - Number(today.slice(8, 10)) + 1;
  const allowance = Math.max(0, (overall.amount - before) / daysLeft);
  return { allowance, spentToday };
}

/** Dates on which a recurring rule should create an entry, after its last one, up to today. */
export function dueRecurringDates(rule: RecurringRule, today: string): string[] {
  if (!rule.active) return [];
  const start = rule.lastDate ? addDays(rule.lastDate, 1) : rule.startDate;
  if (start > today) return [];
  // Never back-fill more than a year, even if the app was not opened for a long time.
  const from = diffInCalendarDays(start, today) > 366 ? addDays(today, -366) : start;
  return eachDay(from, today).filter((date) => {
    if (rule.frequency === "weekly") return weekdayOf(date) === rule.day;
    const [y, m, d] = date.split("-").map(Number) as [number, number, number];
    // A rule for the 31st runs on the last day of shorter months.
    return d === Math.min(rule.day, daysInMonth(y, m - 1));
  });
}

export function goalProgress(goal: SavingGoal): number {
  if (goal.target <= 0) return 0;
  return Math.min(1, goal.saved / goal.target);
}

/** Days in the month so far (up to today) on which nothing was spent. */
export function noSpendDays(txs: readonly Transaction[], today: string): number {
  const { from } = monthRange(monthOf(today));
  const spentOn = new Set(txs.filter((t) => t.type === "expense").map((t) => t.date));
  return eachDay(from, today).filter((d) => !spentOn.has(d)).length;
}

export type Insight =
  | { kind: "categoryUp"; categoryId: string; percent: number }
  | { kind: "categoryDown"; categoryId: string; percent: number }
  | { kind: "withinBudget"; categoryId: string | null }
  | { kind: "nearBudget"; categoryId: string | null; percent: number };

/**
 * Gentle observations: week-over-week changes in a category (this week so far against the same
 * days of last week) and how budgets are doing. Never judgmental; the UI phrases them kindly.
 */
export function insights(
  txs: readonly Transaction[],
  budgets: readonly Budget[],
  today: string,
): Insight[] {
  const out: Insight[] = [];
  const weekStart = startOfWeek(today);
  const elapsed = diffInCalendarDays(weekStart, today);
  const thisWeek = totalsBetween(txs, weekStart, today).byCategory;
  const lastStart = addDays(weekStart, -7);
  const lastWeek = totalsBetween(txs, lastStart, addDays(lastStart, elapsed)).byCategory;
  for (const [categoryId, now] of thisWeek) {
    const before = lastWeek.get(categoryId) ?? 0;
    if (before <= 0) continue;
    const percent = Math.round(((now - before) / before) * 100);
    if (percent >= 15) out.push({ kind: "categoryUp", categoryId, percent });
    else if (percent <= -15) out.push({ kind: "categoryDown", categoryId, percent: -percent });
  }
  for (const status of budgetStatuses(budgets, txs, monthOf(today))) {
    if (status.ratio >= 0.85 && status.ratio <= 1) {
      out.push({
        kind: "nearBudget",
        categoryId: status.budget.categoryId,
        percent: Math.round(status.ratio * 100),
      });
    } else if (status.ratio < 0.85) {
      out.push({ kind: "withinBudget", categoryId: status.budget.categoryId });
    }
  }
  return out;
}

/** Spending per day for the last `days` days, oldest first (for the small trend chart). */
export function dailySpending(
  txs: readonly Transaction[],
  today: string,
  days: number,
): { date: string; amount: number }[] {
  const from = addDays(today, -(days - 1));
  const sums = new Map<string, number>();
  for (const tx of txs) {
    if (tx.type === "expense" && tx.date >= from && tx.date <= today) {
      sums.set(tx.date, (sums.get(tx.date) ?? 0) + tx.amount);
    }
  }
  return eachDay(from, today).map((date) => ({ date, amount: sums.get(date) ?? 0 }));
}

/** Sort newest first, then by creation time. */
export function byNewest(a: Transaction, b: Transaction): number {
  return dayIndex(b.date) - dayIndex(a.date) || b.createdAt.localeCompare(a.createdAt);
}
