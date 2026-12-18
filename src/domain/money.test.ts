import { describe, expect, it } from "vitest";
import {
  budgetStatuses,
  dailyAllowance,
  dueRecurringDates,
  insights,
  monthTotals,
  noSpendDays,
  type RecurringRule,
  type Transaction,
} from "./money";

let n = 0;
function tx(
  date: string,
  amount: number,
  categoryId = "cat-food",
  type: Transaction["type"] = "expense",
): Transaction {
  return {
    id: String(n++),
    type,
    amount,
    categoryId,
    note: "",
    date,
    createdAt: `${date}T10:00:00Z`,
    source: null,
  };
}

describe("money totals and budgets", () => {
  const txs = [
    tx("2026-12-01", 100),
    tx("2026-12-03", 50, "cat-shopping"),
    tx("2026-12-05", 1000, "cat-salary", "income"),
    tx("2026-11-30", 999),
  ];

  it("totals a month by type and category", () => {
    const totals = monthTotals(txs, "2026-12");
    expect(totals.expense).toBe(150);
    expect(totals.income).toBe(1000);
    expect(totals.byCategory.get("cat-food")).toBe(100);
  });

  it("reports budget use overall and per category", () => {
    const [overall, food] = budgetStatuses(
      [
        { id: "b1", categoryId: null, amount: 300 },
        { id: "b2", categoryId: "cat-food", amount: 80 },
      ],
      txs,
      "2026-12",
    );
    expect(overall?.remaining).toBe(150);
    expect(food?.ratio).toBeCloseTo(1.25);
  });

  it("shares what is left of the budget over the remaining days", () => {
    const result = dailyAllowance(
      { id: "b", categoryId: null, amount: 3100 },
      [tx("2026-12-01", 100), tx("2026-12-02", 40)],
      "2026-12-02",
    );
    // 3000 left at the start of the 2nd, 30 days left including today.
    expect(result?.allowance).toBe(100);
    expect(result?.spentToday).toBe(40);
  });

  it("counts no-spend days so far this month", () => {
    expect(noSpendDays([tx("2026-12-02", 10)], "2026-12-04")).toBe(3);
  });
});

describe("recurring entries", () => {
  const rule: RecurringRule = {
    id: "r",
    title: "Rent",
    type: "expense",
    amount: 10,
    categoryId: "cat-other",
    frequency: "monthly",
    day: 31,
    startDate: "2026-01-15",
    lastDate: null,
    active: true,
  };

  it("runs on the last day of shorter months", () => {
    expect(dueRecurringDates(rule, "2026-03-01")).toEqual(["2026-01-31", "2026-02-28"]);
  });

  it("never repeats dates before the last one", () => {
    expect(dueRecurringDates({ ...rule, lastDate: "2026-02-28" }, "2026-03-31")).toEqual([
      "2026-03-31",
    ]);
  });

  it("handles weekly rules and paused rules", () => {
    const weekly = { ...rule, frequency: "weekly" as const, day: 1, startDate: "2026-12-01" };
    expect(dueRecurringDates(weekly, "2026-12-15")).toEqual(["2026-12-07", "2026-12-14"]);
    expect(dueRecurringDates({ ...weekly, active: false }, "2026-12-15")).toEqual([]);
  });
});

describe("insights", () => {
  it("notices a category that went up week over week", () => {
    // Thursday 2026-12-17; the week starts Monday 2026-12-14.
    const txs = [tx("2026-12-08", 100, "cat-shopping"), tx("2026-12-15", 150, "cat-shopping")];
    expect(insights(txs, [], "2026-12-17")).toContainEqual({
      kind: "categoryUp",
      categoryId: "cat-shopping",
      percent: 50,
    });
  });
});
