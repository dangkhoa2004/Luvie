import {
  dueRecurringDates,
  type Budget,
  type MoneyCategory,
  type RecurringFrequency,
  type RecurringRule,
  type SavingGoal,
  type Transaction,
  type TxType,
} from "@/domain/money";
import { addDays, isDateOnly, toLocalDateString } from "@/domain/calendar-date";
import { newId, NotFoundError, requireAmount, requireText, ValidationError } from "@/domain/errors";
import type { DataStore } from "../storage/data-store";
import type { LuvieDocument } from "../storage/document";

export interface MoneySnapshot {
  categories: MoneyCategory[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingGoal[];
  recurring: RecurringRule[];
}

export interface TransactionInput {
  type: TxType;
  amount: number;
  categoryId: string;
  note: string;
  date: string;
}

export interface RecurringInput {
  title: string;
  type: TxType;
  amount: number;
  categoryId: string;
  frequency: RecurringFrequency;
  day: number;
  startDate: string;
}

function requireDate(date: string): string {
  if (!isDateOnly(date)) throw new ValidationError("Pick a date.");
  return date;
}

function requireCategory(doc: LuvieDocument, categoryId: string, type: TxType): void {
  const category = doc.money.categories.find((c) => c.id === categoryId);
  if (!category || category.type !== type) throw new ValidationError("Pick a category.");
}

/** Builds a validated transaction; shared with the closet ("add to spending"). */
export function makeTransaction(
  doc: LuvieDocument,
  input: TransactionInput,
  now: Date,
  source: Transaction["source"] = null,
): Transaction {
  requireAmount(input.amount);
  requireDate(input.date);
  requireCategory(doc, input.categoryId, input.type);
  const note = input.note.trim();
  if (note.length > 200) throw new ValidationError("Keep it under 200 characters.");
  return {
    id: newId(),
    type: input.type,
    amount: input.amount,
    categoryId: input.categoryId,
    note,
    date: input.date,
    createdAt: now.toISOString(),
    source,
  };
}

export class MoneyRepository {
  constructor(
    private readonly store: DataStore,
    private readonly now: () => Date,
  ) {}

  snapshot(): Promise<MoneySnapshot> {
    return Promise.resolve(this.store.read((doc) => structuredClone(doc.money)));
  }

  async addTransaction(input: TransactionInput): Promise<string> {
    return this.store.mutate((doc) => {
      const tx = makeTransaction(doc, input, this.now());
      doc.money.transactions.push(tx);
      return tx.id;
    });
  }

  async updateTransaction(id: string, input: TransactionInput): Promise<void> {
    await this.store.mutate((doc) => {
      const index = doc.money.transactions.findIndex((t) => t.id === id);
      const old = doc.money.transactions[index];
      if (!old) throw new NotFoundError("That item no longer exists.");
      const next = makeTransaction(doc, input, this.now(), old.source);
      doc.money.transactions[index] = { ...next, id: old.id, createdAt: old.createdAt };
    });
  }

  async deleteTransaction(id: string): Promise<void> {
    await this.store.mutate((doc) => {
      doc.money.transactions = doc.money.transactions.filter((t) => t.id !== id);
    });
  }

  async addCategory(input: {
    name: string;
    emoji: string;
    color: string;
    type: TxType;
  }): Promise<string> {
    const name = requireText(input.name, "Give it a name.", 30);
    return this.store.mutate((doc) => {
      const category: MoneyCategory = {
        id: newId(),
        key: null,
        name,
        emoji: input.emoji || "✨",
        color: input.color,
        type: input.type,
        archived: false,
      };
      doc.money.categories.push(category);
      return category.id;
    });
  }

  /** Hides a category from pickers. Past entries keep it, so history stays correct. */
  async setCategoryArchived(id: string, archived: boolean): Promise<void> {
    await this.store.mutate((doc) => {
      const category = doc.money.categories.find((c) => c.id === id);
      if (!category) throw new NotFoundError("That item no longer exists.");
      category.archived = archived;
    });
  }

  /** Sets the monthly budget for a category (or overall when null). An amount of null removes it. */
  async setBudget(categoryId: string | null, amount: number | null): Promise<void> {
    if (amount !== null) requireAmount(amount);
    await this.store.mutate((doc) => {
      const existing = doc.money.budgets.find((b) => b.categoryId === categoryId);
      if (amount === null) {
        doc.money.budgets = doc.money.budgets.filter((b) => b.categoryId !== categoryId);
      } else if (existing) {
        existing.amount = amount;
      } else {
        doc.money.budgets.push({ id: newId(), categoryId, amount });
      }
    });
  }

  async addGoal(input: {
    name: string;
    emoji: string;
    target: number;
    deadline: string | null;
  }): Promise<string> {
    const name = requireText(input.name, "Give it a name.", 40);
    requireAmount(input.target);
    if (input.deadline !== null) requireDate(input.deadline);
    return this.store.mutate((doc) => {
      const goal: SavingGoal = {
        id: newId(),
        name,
        emoji: input.emoji || "🎀",
        target: input.target,
        saved: 0,
        deadline: input.deadline,
        createdAt: this.now().toISOString(),
      };
      doc.money.goals.push(goal);
      return goal.id;
    });
  }

  /** Adds (or with a negative amount, takes out) savings. Never goes below zero. */
  async addToGoal(id: string, amount: number): Promise<void> {
    if (!Number.isFinite(amount) || amount === 0)
      throw new ValidationError("Enter an amount above 0.");
    await this.store.mutate((doc) => {
      const goal = doc.money.goals.find((g) => g.id === id);
      if (!goal) throw new NotFoundError("That item no longer exists.");
      goal.saved = Math.max(0, goal.saved + amount);
    });
  }

  async deleteGoal(id: string): Promise<void> {
    await this.store.mutate((doc) => {
      doc.money.goals = doc.money.goals.filter((g) => g.id !== id);
    });
  }

  async addRecurring(input: RecurringInput): Promise<string> {
    const title = requireText(input.title, "Give it a name.", 40);
    requireAmount(input.amount);
    requireDate(input.startDate);
    const maxDay = input.frequency === "weekly" ? 6 : 31;
    const minDay = input.frequency === "weekly" ? 0 : 1;
    if (!Number.isInteger(input.day) || input.day < minDay || input.day > maxDay) {
      throw new ValidationError("Pick a date.");
    }
    return this.store.mutate((doc) => {
      requireCategory(doc, input.categoryId, input.type);
      const rule: RecurringRule = { ...input, title, id: newId(), lastDate: null, active: true };
      doc.money.recurring.push(rule);
      return rule.id;
    });
  }

  async setRecurringActive(id: string, active: boolean): Promise<void> {
    await this.store.mutate((doc) => {
      const rule = doc.money.recurring.find((r) => r.id === id);
      if (!rule) throw new NotFoundError("That item no longer exists.");
      // Resuming does not back-fill the paused period: entries start again from today.
      if (active && !rule.active) {
        const yesterday = addDays(toLocalDateString(this.now()), -1);
        if (rule.startDate <= yesterday) rule.lastDate = yesterday;
      }
      rule.active = active;
    });
  }

  async deleteRecurring(id: string): Promise<void> {
    await this.store.mutate((doc) => {
      doc.money.recurring = doc.money.recurring.filter((r) => r.id !== id);
    });
  }

  /** Creates the entries recurring rules owe up to today. Returns how many were created. */
  async applyRecurring(today: string): Promise<number> {
    const pending = this.store.read((doc) =>
      doc.money.recurring.some((r) => dueRecurringDates(r, today).length > 0),
    );
    if (!pending) return 0;
    return this.store.mutate((doc) => {
      let created = 0;
      for (const rule of doc.money.recurring) {
        const dates = dueRecurringDates(rule, today);
        for (const date of dates) {
          const category = doc.money.categories.find((c) => c.id === rule.categoryId);
          if (!category) continue;
          doc.money.transactions.push({
            id: newId(),
            type: rule.type,
            amount: rule.amount,
            categoryId: rule.categoryId,
            note: rule.title,
            date,
            createdAt: this.now().toISOString(),
            source: { kind: "recurring", id: rule.id },
          });
          created++;
        }
        // Advance even on days without an entry, so the same range is never scanned twice.
        if (rule.active && rule.startDate <= today) rule.lastDate = today;
      }
      return created;
    });
  }
}
