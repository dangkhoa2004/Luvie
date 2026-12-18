import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRepos } from "@/app/repo-context";
import { invalidateDomains, useMoney, useSettingsValue } from "@/hooks/data";
import { checkReminders } from "@/domain/wellness";
import { budgetStatuses } from "@/domain/money";
import { monthOf, toLocalDateString } from "@/domain/calendar-date";
import { sendNotification } from "@/infrastructure/tauri/platform";
import { defineMessages, messagesFor } from "@/i18n/core";
import { common } from "@/i18n/common";

const messages = defineMessages({
  en: {
    reminder: "Luvie ♡",
    budgetTitle: "A little budget note ♡",
    budgetOverall: (pct: number) => `You've used ${String(pct)}% of this month's budget.`,
    budgetCategory: (name: string, pct: number) =>
      `${name}: ${String(pct)}% of this month's budget used.`,
  },
  vi: {
    reminder: "Luvie ♡",
    budgetTitle: "Nhắc nhẹ về ngân sách ♡",
    budgetOverall: (pct: number) => `Bạn đã dùng ${String(pct)}% ngân sách tháng này.`,
    budgetCategory: (name: string, pct: number) =>
      `${name}: đã dùng ${String(pct)}% ngân sách tháng này.`,
  },
});

/** Longest single wait; the timer also re-checks when the window regains focus. */
const MAX_WAIT_MS = 60 * 60 * 1000;

/**
 * Local reminder scheduler: one timer armed for the earliest upcoming reminder. Reminders are
 * marked as delivered BEFORE the notification is shown, so each one arrives at most once.
 * Reminders only arrive while Luvie is running (it stays in the tray when the window closes).
 */
export function ReminderScheduler() {
  const { wellness } = useRepos();
  const qc = useQueryClient();
  const { notifyWellness } = useSettingsValue();

  useEffect(() => {
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let running = false;

    const check = async (): Promise<void> => {
      if (disposed || running) return;
      running = true;
      let wait = MAX_WAIT_MS;
      try {
        const now = new Date();
        const { due, missed, nextAt } = checkReminders(wellness.reminders(), now);
        const handled = [...due, ...missed].map((r) => r.id);
        if (handled.length > 0) {
          await wellness.markFired(handled, now);
          await invalidateDomains(qc, ["wellness"]);
        }
        if (notifyWellness) {
          for (const r of due) await sendNotification(messagesFor(messages).reminder, r.title);
        }
        if (nextAt) wait = Math.min(MAX_WAIT_MS, Math.max(1_000, nextAt.getTime() - Date.now()));
      } catch {
        // Retry later; a transient error must not stop the scheduler for good.
      } finally {
        running = false;
        if (!disposed) {
          clearTimeout(timer);
          timer = setTimeout(() => void check(), wait);
        }
      }
    };

    const onFocus = () => void check();
    window.addEventListener("focus", onFocus);
    // Re-arm when reminders change.
    const unsubscribe = qc.getQueryCache().subscribe((event) => {
      const [head] = event.query.queryKey as unknown[];
      if (event.type === "updated" && head === "wellness" && event.action.type === "success") {
        clearTimeout(timer);
        timer = setTimeout(() => void check(), 300);
      }
    });
    void check();
    return () => {
      disposed = true;
      clearTimeout(timer);
      window.removeEventListener("focus", onFocus);
      unsubscribe();
    };
  }, [wellness, qc, notifyWellness]);

  return null;
}

/**
 * A gentle, once-a-month note when a budget reaches 90%. The user can turn budget notifications
 * off in Settings; nothing is sent more than once per budget per month.
 */
export function BudgetWatcher() {
  const { settings } = useRepos();
  const { notifyBudget } = useSettingsValue();
  const { data: money } = useMoney();

  useEffect(() => {
    if (!money || !notifyBudget) return;
    const month = monthOf(toLocalDateString(new Date()));
    const t = messagesFor(messages);
    const names = messagesFor(common).categories;
    void (async () => {
      for (const status of budgetStatuses(money.budgets, money.transactions, month)) {
        if (status.ratio < 0.9) continue;
        const key = `budget-alert:${status.budget.id}`;
        if (settings.getState(key) === month) continue;
        await settings.setState(key, month);
        const pct = Math.round(status.ratio * 100);
        const category = money.categories.find((c) => c.id === status.budget.categoryId);
        const name = category ? (category.key ? names[category.key] : category.name) : null;
        await sendNotification(
          t.budgetTitle,
          name ? t.budgetCategory(name, pct) : t.budgetOverall(pct),
        );
      }
    })().catch(() => undefined);
  }, [money, notifyBudget, settings]);

  return null;
}
