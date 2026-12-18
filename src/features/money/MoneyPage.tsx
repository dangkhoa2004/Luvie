import { useMemo, useState } from "react";
import { Bar, BarChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Pencil,
  Play,
  PiggyBank,
  Plus,
  Repeat,
  Trash2,
} from "lucide-react";
import {
  budgetStatuses,
  byNewest,
  dailySpending,
  goalProgress,
  insights,
  monthTotals,
  noSpendDays,
  type MoneyCategory,
  type SavingGoal,
  type Transaction,
  type TxType,
} from "@/domain/money";
import { monthOf } from "@/domain/calendar-date";
import { useAction, useMoney, useSettingsValue } from "@/hooks/data";
import {
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Field,
  IconButton,
  Input,
  SegmentedControl,
  Select,
} from "@/components/ui/primitives";
import { Meter, Page, SectionTitle, StatTile } from "@/components/ui/luvie";
import { categoryName, ModuleHeader, parseAmount, Tabs, useTab, useToday } from "@/features/shared";
import { TransactionDialog, txMessages } from "./TransactionDialog";
import { formatMoney, formatMonth, formatShortDate } from "@/lib/format";
import { defineMessages } from "@/i18n/core";
import { useMessages } from "@/i18n/react";
import { common, errorText } from "@/i18n/common";
import type { Currency } from "@/domain/types";

const m = defineMessages({
  en: {
    title: "Money",
    subtitle: "Your spending, budgets and little saving dreams.",
    tabs: {
      overview: "Overview",
      history: "History",
      budgets: "Budgets",
      goals: "Saving goals",
      recurring: "Recurring",
    },
    add: "Add entry",
    prevMonth: "Previous month",
    nextMonth: "Next month",
    spent: "Spent",
    income: "Income",
    balance: "Balance",
    monthBudget: (month: string) => `${month} budget`,
    budget: "Budget",
    remaining: "Remaining",
    over: (amount: string) => `${amount} over the plan`,
    noBudget: "No monthly budget yet. A budget helps you see how much is left ♡",
    setBudget: "Set a budget",
    byCategory: "Where it went",
    last14: "Last 14 days",
    nothingYet: "Nothing here yet",
    nothingYetBody: "Add your first entry and Luvie will draw the picture for you.",
    insightsTitle: "Little notes",
    up: (name: string, pct: number) =>
      `You spent ${String(pct)}% more on ${name.toLowerCase()} this week than last week.`,
    down: (name: string, pct: number) => `${name} is ${String(pct)}% lower than last week. Nice ♡`,
    within: (name: string) => `You are still within your ${name.toLowerCase()} budget ♡`,
    withinAll: "You are still within this month's budget ♡",
    near: (name: string, pct: number) =>
      `${name} has used ${String(pct)}% of its budget. A gentle heads-up.`,
    nearAll: (pct: number) => `${String(pct)}% of this month's budget is used. A gentle heads-up.`,
    noSpend: (n: number) => `${String(n)} no-spend day${n === 1 ? "" : "s"} this month`,
    filterAll: "All",
    filterLabel: "Show",
    delete: "Delete this entry?",
    deleteBody: "It will be removed from your history.",
    overall: "Whole month",
    overallHint: "All spending in a month",
    perCategory: "Per category",
    amountPlaceholder: "No limit",
    saveBudgets: "Save budgets",
    saved: "Saved ♡",
    categories: "Your categories",
    newCategory: "New category",
    name: "Name",
    emoji: "Emoji",
    color: "Color",
    hide: "Hide",
    show: "Show",
    hidden: "hidden",
    goalsEmpty: "No saving goals yet",
    goalsEmptyBody: "A new bag, a trip, a concert? Give your dream a name.",
    newGoal: "New goal",
    goal: "Goal",
    saved2: "Saved",
    target: "Target",
    deadline: "Target date",
    addMoney: "Add",
    takeOut: "Take out",
    reached: "Goal reached! ♡",
    deleteGoal: "Delete this goal?",
    deleteGoalBody: "Your saved progress for it will be removed.",
    recurringEmpty: "No recurring entries",
    recurringEmptyBody:
      "Rent, subscriptions or a monthly allowance can be added once and appear by themselves.",
    newRecurring: "New recurring entry",
    every: "Repeats",
    monthly: "Monthly",
    weekly: "Weekly",
    dayOfMonth: "Day of month",
    weekday: "Weekday",
    starts: "Starts on",
    paused: "Paused",
    pause: "Pause",
    resume: "Resume",
    monthlyOn: (d: number) => `Every month on day ${String(d)}`,
    weeklyOn: (d: string) => `Every ${d}`,
    deleteRecurring: "Delete this recurring entry?",
    deleteRecurringBody: "Entries already added stay in your history.",
    fromCloset: "from Closet",
    auto: "automatic",
  },
  vi: {
    title: "Chi tiêu",
    subtitle: "Tiền bạc, ngân sách và những ước mơ tiết kiệm nhỏ xinh.",
    tabs: {
      overview: "Tổng quan",
      history: "Lịch sử",
      budgets: "Ngân sách",
      goals: "Mục tiêu tiết kiệm",
      recurring: "Định kỳ",
    },
    add: "Thêm khoản",
    prevMonth: "Tháng trước",
    nextMonth: "Tháng sau",
    spent: "Đã chi",
    income: "Thu nhập",
    balance: "Còn lại",
    monthBudget: (month: string) => `Ngân sách ${month}`,
    budget: "Ngân sách",
    remaining: "Còn lại",
    over: (amount: string) => `Vượt kế hoạch ${amount}`,
    noBudget: "Chưa có ngân sách tháng. Đặt ngân sách để biết mình còn bao nhiêu nha ♡",
    setBudget: "Đặt ngân sách",
    byCategory: "Tiền đi đâu",
    last14: "14 ngày qua",
    nothingYet: "Chưa có gì ở đây",
    nothingYetBody: "Thêm khoản đầu tiên, Luvie sẽ vẽ bức tranh chi tiêu cho bạn.",
    insightsTitle: "Ghi chú nhỏ",
    up: (name: string, pct: number) =>
      `Tuần này bạn chi cho ${name.toLowerCase()} nhiều hơn tuần trước ${String(pct)}%.`,
    down: (name: string, pct: number) => `${name} thấp hơn tuần trước ${String(pct)}%. Tuyệt ghê ♡`,
    within: (name: string) => `Bạn vẫn trong ngân sách ${name.toLowerCase()} ♡`,
    withinAll: "Bạn vẫn trong ngân sách tháng này ♡",
    near: (name: string, pct: number) =>
      `${name} đã dùng ${String(pct)}% ngân sách. Nhắc nhẹ thôi nha.`,
    nearAll: (pct: number) => `Đã dùng ${String(pct)}% ngân sách tháng này. Nhắc nhẹ thôi nha.`,
    noSpend: (n: number) => `${String(n)} ngày không tiêu gì trong tháng này`,
    filterAll: "Tất cả",
    filterLabel: "Hiển thị",
    delete: "Xóa khoản này?",
    deleteBody: "Khoản này sẽ bị xóa khỏi lịch sử.",
    overall: "Cả tháng",
    overallHint: "Tổng chi tiêu trong tháng",
    perCategory: "Theo danh mục",
    amountPlaceholder: "Không giới hạn",
    saveBudgets: "Lưu ngân sách",
    saved: "Đã lưu ♡",
    categories: "Danh mục của bạn",
    newCategory: "Danh mục mới",
    name: "Tên",
    emoji: "Emoji",
    color: "Màu",
    hide: "Ẩn",
    show: "Hiện",
    hidden: "đang ẩn",
    goalsEmpty: "Chưa có mục tiêu tiết kiệm",
    goalsEmptyBody: "Túi mới, chuyến đi, buổi concert? Đặt tên cho ước mơ của bạn nha.",
    newGoal: "Mục tiêu mới",
    goal: "Mục tiêu",
    saved2: "Đã để dành",
    target: "Cần",
    deadline: "Ngày mong muốn",
    addMoney: "Thêm",
    takeOut: "Rút ra",
    reached: "Đạt mục tiêu rồi! ♡",
    deleteGoal: "Xóa mục tiêu này?",
    deleteGoalBody: "Tiến độ đã lưu của mục tiêu sẽ bị xóa.",
    recurringEmpty: "Chưa có khoản định kỳ",
    recurringEmptyBody:
      "Tiền nhà, gói đăng ký hay tiền tiêu vặt hằng tháng: thêm một lần là tự xuất hiện.",
    newRecurring: "Khoản định kỳ mới",
    every: "Lặp lại",
    monthly: "Hằng tháng",
    weekly: "Hằng tuần",
    dayOfMonth: "Ngày trong tháng",
    weekday: "Thứ",
    starts: "Bắt đầu từ",
    paused: "Đang tạm dừng",
    pause: "Tạm dừng",
    resume: "Tiếp tục",
    monthlyOn: (d: number) => `Ngày ${String(d)} hằng tháng`,
    weeklyOn: (d: string) => `Mỗi ${d}`,
    deleteRecurring: "Xóa khoản định kỳ này?",
    deleteRecurringBody: "Các khoản đã thêm vẫn giữ trong lịch sử.",
    fromCloset: "từ Tủ đồ",
    auto: "tự động",
  },
});

const TABS = ["overview", "history", "budgets", "goals", "recurring"] as const;
type Tab = (typeof TABS)[number];

export function MoneyPage() {
  const t = useMessages(m);
  const [tab, setTab] = useTab<Tab>(TABS, "overview");
  const [adding, setAdding] = useState(false);
  return (
    <Page>
      <ModuleHeader
        emoji="💖"
        title={t.title}
        subtitle={t.subtitle}
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden="true" />
            {t.add}
          </Button>
        }
      />
      <Tabs
        label={t.title}
        value={tab}
        onChange={setTab}
        tabs={TABS.map((v) => ({ value: v, label: t.tabs[v] }))}
      />
      {tab === "overview" && <Overview />}
      {tab === "history" && <History />}
      {tab === "budgets" && <Budgets />}
      {tab === "goals" && <Goals />}
      {tab === "recurring" && <Recurring />}
      {adding ? <TransactionDialog open onOpenChange={setAdding} /> : null}
    </Page>
  );
}

function shiftMonth(month: string, by: number): string {
  const [y, mo] = month.split("-").map(Number) as [number, number];
  const d = new Date(y, mo - 1 + by, 1);
  return `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function Overview() {
  const t = useMessages(m);
  const today = useToday();
  const { currency } = useSettingsValue();
  const { data: money } = useMoney();
  const [month, setMonth] = useState(monthOf(today));
  const [, setTab] = useTab<Tab>(TABS, "overview");
  if (!money) return null;

  const totals = monthTotals(money.transactions, month);
  const overall = money.budgets.find((b) => b.categoryId === null);
  const statuses = budgetStatuses(money.budgets, money.transactions, month);
  const overallStatus = statuses.find((s) => s.budget.categoryId === null);
  const byId = new Map(money.categories.map((c) => [c.id, c]));
  const slices = [...totals.byCategory.entries()]
    .map(([id, amount]) => ({
      category: byId.get(id),
      id,
      amount,
      fill: byId.get(id)?.color ?? "#ccc",
    }))
    .sort((a, b) => b.amount - a.amount);
  const trend = dailySpending(money.transactions, today, 14);
  const notes = month === monthOf(today) ? insights(money.transactions, money.budgets, today) : [];
  const fmt = (n: number) => formatMoney(n, currency);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <IconButton label={t.prevMonth} onClick={() => setMonth(shiftMonth(month, -1))}>
          <ChevronLeft size={18} />
        </IconButton>
        <span className="min-w-40 text-center text-base font-bold capitalize">
          {formatMonth(month)}
        </span>
        <IconButton
          label={t.nextMonth}
          onClick={() => setMonth(shiftMonth(month, 1))}
          disabled={month >= monthOf(today)}
        >
          <ChevronRight size={18} />
        </IconButton>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile emoji="🛍️" label={t.spent} value={fmt(totals.expense)} />
        <StatTile emoji="💌" label={t.income} value={fmt(totals.income)} />
        <StatTile emoji="🎀" label={t.balance} value={fmt(totals.income - totals.expense)} />
      </div>

      <section className="card neon p-5">
        <SectionTitle>{t.monthBudget(formatMonth(month))}</SectionTitle>
        {overall && overallStatus ? (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div>
                <p className="text-text-muted">{t.budget}</p>
                <p className="text-lg font-bold">{fmt(overall.amount)}</p>
              </div>
              <div>
                <p className="text-text-muted">{t.spent}</p>
                <p className="text-lg font-bold">{fmt(overallStatus.spent)}</p>
              </div>
              <div>
                <p className="text-text-muted">{t.remaining}</p>
                <p className="text-candy text-lg font-extrabold">
                  {fmt(Math.max(0, overallStatus.remaining))}
                </p>
              </div>
            </div>
            <Meter value={overallStatus.ratio} label={t.budget} over={overallStatus.ratio > 1} />
            {overallStatus.ratio > 1 ? (
              <p className="text-xs font-medium text-warning">
                {t.over(fmt(-overallStatus.remaining))}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-text-secondary">{t.noBudget}</p>
            <Button size="sm" onClick={() => setTab("budgets")}>
              {t.setBudget}
            </Button>
          </div>
        )}
      </section>

      {totals.expense === 0 && totals.income === 0 ? (
        <EmptyState
          icon={<PiggyBank size={20} />}
          title={t.nothingYet}
          description={t.nothingYetBody}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="card p-5">
            <SectionTitle>{t.byCategory}</SectionTitle>
            {slices.length > 0 ? (
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <div className="h-44 w-44 shrink-0" aria-hidden="true">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={slices}
                        dataKey="amount"
                        nameKey="id"
                        innerRadius="58%"
                        outerRadius="100%"
                        paddingAngle={3}
                        stroke="none"
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="flex w-full flex-col gap-2">
                  {slices.map((s) => {
                    const status = statuses.find((st) => st.budget.categoryId === s.id);
                    return (
                      <li key={s.id} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ background: s.category?.color }}
                              aria-hidden="true"
                            />
                            <span aria-hidden="true">{s.category?.emoji}</span>
                            <span className="truncate">{categoryName(s.category)}</span>
                          </span>
                          <span className="font-semibold">
                            {fmt(s.amount)}{" "}
                            <span className="text-xs font-normal text-text-muted">
                              {Math.round((s.amount / totals.expense) * 100)}%
                            </span>
                          </span>
                        </div>
                        {status ? (
                          <Meter
                            value={status.ratio}
                            label={categoryName(s.category)}
                            over={status.ratio > 1}
                          />
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : (
              <p className="text-sm text-text-secondary">{t.nothingYet}</p>
            )}
          </section>

          <section className="card p-5">
            <SectionTitle>{t.last14}</SectionTitle>
            <div className="h-48" aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trend}>
                  <XAxis
                    dataKey="date"
                    tickFormatter={(d: string) => d.slice(8)}
                    tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--surface)" }}
                    formatter={(v) => fmt(Number(v))}
                    labelFormatter={(d) => (typeof d === "string" ? formatShortDate(d, today) : "")}
                    contentStyle={{
                      background: "var(--background)",
                      border: "1px solid var(--border)",
                      borderRadius: 12,
                    }}
                  />
                  <Bar dataKey="amount" radius={[8, 8, 8, 8]} fill="var(--primary)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {notes.length > 0 || month === monthOf(today) ? (
        <section className="card p-5">
          <SectionTitle>{t.insightsTitle}</SectionTitle>
          <ul className="flex flex-col gap-2 text-sm">
            {notes.map((note, i) => {
              const name = categoryName(
                byId.get(("categoryId" in note ? note.categoryId : null) ?? ""),
              );
              const text =
                note.kind === "categoryUp"
                  ? t.up(name, note.percent)
                  : note.kind === "categoryDown"
                    ? t.down(name, note.percent)
                    : note.kind === "withinBudget"
                      ? note.categoryId
                        ? t.within(name)
                        : t.withinAll
                      : note.categoryId
                        ? t.near(name, note.percent)
                        : t.nearAll(note.percent);
              return (
                <li key={i} className="chip rounded-2xl px-3 py-2">
                  {text}
                </li>
              );
            })}
            <li className="chip rounded-2xl px-3 py-2">
              🌷 {t.noSpend(noSpendDays(money.transactions, today))}
            </li>
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function History() {
  const t = useMessages(m);
  const tx = useMessages(txMessages);
  const c = useMessages(common);
  const today = useToday();
  const { currency } = useSettingsValue();
  const { data: money } = useMoney();
  const [filter, setFilter] = useState<"all" | TxType>("all");
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const remove = useAction((r, id: string) => r.money.deleteTransaction(id), ["money"]);

  const groups = useMemo(() => {
    const list = (money?.transactions ?? [])
      .filter((x) => filter === "all" || x.type === filter)
      .sort(byNewest);
    const out = new Map<string, Transaction[]>();
    for (const x of list) out.set(x.date, [...(out.get(x.date) ?? []), x]);
    return [...out.entries()];
  }, [money, filter]);
  if (!money) return null;
  const byId = new Map(money.categories.map((c) => [c.id, c]));

  return (
    <div className="flex flex-col gap-4">
      <SegmentedControl
        label={t.filterLabel}
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: t.filterAll },
          { value: "expense", label: tx.expense },
          { value: "income", label: tx.income },
        ]}
      />
      {groups.length === 0 ? (
        <EmptyState
          icon={<PiggyBank size={20} />}
          title={t.nothingYet}
          description={t.nothingYetBody}
        />
      ) : (
        groups.map(([date, items]) => (
          <section key={date} className="card p-4">
            <h3 className="mb-2 px-1 text-xs font-bold tracking-wide text-text-muted uppercase">
              {formatShortDate(date, today)}
            </h3>
            <ul className="flex flex-col">
              {items.map((item) => {
                const cat = byId.get(item.categoryId);
                return (
                  <li
                    key={item.id}
                    className="flex items-center gap-3 rounded-2xl px-2 py-2 hover:bg-surface"
                  >
                    <span
                      className="chip flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg"
                      aria-hidden="true"
                    >
                      {cat?.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {item.note || categoryName(cat)}
                      </p>
                      <p className="truncate text-xs text-text-muted">
                        {categoryName(cat)}
                        {item.source?.kind === "recurring" ? ` · ${t.auto}` : ""}
                        {item.source?.kind === "closet" ? ` · ${t.fromCloset}` : ""}
                      </p>
                    </div>
                    <span
                      className={item.type === "income" ? "font-bold text-success" : "font-bold"}
                    >
                      {item.type === "income" ? "+" : "−"}
                      {formatMoney(item.amount, currency)}
                    </span>
                    <IconButton label={tx.edit} onClick={() => setEditing(item)}>
                      <Pencil size={14} />
                    </IconButton>
                    <IconButton label={t.delete} onClick={() => setDeleting(item)}>
                      <Trash2 size={14} />
                    </IconButton>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
      {editing ? (
        <TransactionDialog
          key={editing.id}
          open
          editing={editing}
          onOpenChange={(o) => !o && setEditing(null)}
        />
      ) : null}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t.delete}
        description={t.deleteBody}
        confirmLabel={c.actions.delete}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
      />
    </div>
  );
}

function Budgets() {
  const t = useMessages(m);
  const { currency } = useSettingsValue();
  const { data: money } = useMoney();
  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  const [savedNote, setSavedNote] = useState(false);
  const save = useAction(
    async (r, entries: [string | null, number | null][]) => {
      for (const [categoryId, amount] of entries) await r.money.setBudget(categoryId, amount);
    },
    ["money"],
  );
  const archive = useAction(
    (r, x: { id: string; archived: boolean }) => r.money.setCategoryArchived(x.id, x.archived),
    ["money"],
  );
  const [creating, setCreating] = useState(false);
  if (!money) return null;

  const key = (id: string | null) => id ?? "__overall";
  const current: Record<string, string> = {};
  for (const b of money.budgets) current[key(b.categoryId)] = String(b.amount);
  const values = draft ?? current;
  const expenseCats = money.categories.filter((cat) => cat.type === "expense" && !cat.archived);

  const submit = () => {
    const ids: (string | null)[] = [null, ...expenseCats.map((cat) => cat.id)];
    const entries: [string | null, number | null][] = ids.map((id) => {
      const text = values[key(id)] ?? "";
      const n = parseAmount(text);
      return [id, text.trim() === "" || Number.isNaN(n) ? null : n];
    });
    save.mutate(entries, {
      onSuccess: () => {
        setDraft(null);
        setSavedNote(true);
        setTimeout(() => setSavedNote(false), 2000);
      },
    });
  };
  const field = (id: string | null) => (
    <Input
      inputMode="decimal"
      value={values[key(id)] ?? ""}
      placeholder={t.amountPlaceholder}
      onChange={(e) => setDraft({ ...values, [key(id)]: e.target.value })}
      className="w-40"
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <section className="card neon flex flex-col gap-4 p-5">
        <SectionTitle>{t.overall}</SectionTitle>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-text-secondary">{t.overallHint}</p>
          {field(null)}
        </div>
        <SectionTitle>{t.perCategory}</SectionTitle>
        <ul className="flex flex-col gap-2">
          {expenseCats.map((cat) => (
            <li key={cat.id} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm">
                <span aria-hidden="true">{cat.emoji}</span>
                {categoryName(cat)}
              </span>
              {field(cat.id)}
            </li>
          ))}
        </ul>
        {save.error ? (
          <p role="alert" className="text-sm text-danger">
            {errorText(save.error)}
          </p>
        ) : null}
        <div className="flex items-center justify-end gap-3">
          {savedNote ? (
            <span className="text-sm text-success" role="status">
              {t.saved}
            </span>
          ) : null}
          <Button variant="primary" onClick={submit} disabled={save.isPending}>
            {t.saveBudgets}
          </Button>
        </div>
        <p className="text-xs text-text-muted">{currency}</p>
      </section>

      <section className="card p-5">
        <SectionTitle
          action={
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus size={14} aria-hidden="true" />
              {t.newCategory}
            </Button>
          }
        >
          {t.categories}
        </SectionTitle>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {money.categories.map((cat) => (
            <li
              key={cat.id}
              className="chip flex items-center justify-between gap-2 rounded-2xl px-3 py-2 text-sm"
            >
              <span className="flex items-center gap-2">
                <span aria-hidden="true">{cat.emoji}</span>
                {categoryName(cat)}
                {cat.archived ? (
                  <span className="text-xs text-text-muted">({t.hidden})</span>
                ) : null}
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => archive.mutate({ id: cat.id, archived: !cat.archived })}
              >
                {cat.archived ? t.show : t.hide}
              </Button>
            </li>
          ))}
        </ul>
      </section>
      {creating ? <CategoryDialog onClose={() => setCreating(false)} /> : null}
    </div>
  );
}

const COLORS = [
  "#ff3ea5",
  "#b26bff",
  "#ff8fab",
  "#7ab8ff",
  "#6fd3a5",
  "#ffb347",
  "#ff6b6b",
  "#9d8cff",
];

function CategoryDialog({ onClose }: { onClose: () => void }) {
  const t = useMessages(m);
  const tx = useMessages(txMessages);
  const c = useMessages(common);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("✨");
  const [color, setColor] = useState(COLORS[0] ?? "#ff3ea5");
  const [type, setType] = useState<TxType>("expense");
  const add = useAction(
    (r, x: Omit<MoneyCategory, "id" | "key" | "archived">) => r.money.addCategory(x),
    ["money"],
  );
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={t.newCategory}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate({ name, emoji, color, type }, { onSuccess: onClose });
        }}
      >
        <SegmentedControl
          label={tx.type}
          stretch
          value={type}
          onChange={setType}
          options={[
            { value: "expense", label: tx.expense },
            { value: "income", label: tx.income },
          ]}
        />
        <div className="grid grid-cols-[1fr_80px] gap-3">
          <Field label={t.name}>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={30}
              autoFocus
            />
          </Field>
          <Field label={t.emoji}>
            <Input
              value={emoji}
              onChange={(e) => setEmoji(e.target.value)}
              maxLength={4}
              className="text-center"
            />
          </Field>
        </div>
        <div role="radiogroup" aria-label={t.color} className="flex gap-2">
          {COLORS.map((col) => (
            <button
              key={col}
              type="button"
              role="radio"
              aria-checked={color === col}
              aria-label={col}
              onClick={() => setColor(col)}
              className="h-8 w-8 rounded-full border-2"
              style={{
                background: col,
                borderColor: color === col ? "var(--text-primary)" : "transparent",
              }}
            />
          ))}
        </div>
        {add.error ? (
          <p role="alert" className="text-sm text-danger">
            {errorText(add.error)}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>{c.actions.cancel}</Button>
          <Button type="submit" variant="primary">
            {c.actions.add}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function Goals() {
  const t = useMessages(m);
  const { data: money } = useMoney();
  const [creating, setCreating] = useState(false);
  if (!money) return null;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button onClick={() => setCreating(true)}>
          <Plus size={16} aria-hidden="true" />
          {t.newGoal}
        </Button>
      </div>
      {money.goals.length === 0 ? (
        <EmptyState
          icon={<span aria-hidden="true">👛</span>}
          title={t.goalsEmpty}
          description={t.goalsEmptyBody}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {money.goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </div>
      )}
      {creating ? <GoalDialog onClose={() => setCreating(false)} /> : null}
    </div>
  );
}

/** A goal with a chunky block progress bar: motivating and easy to read. */
function GoalCard({ goal }: { goal: SavingGoal }) {
  const t = useMessages(m);
  const c = useMessages(common);
  const { currency } = useSettingsValue();
  const [amount, setAmount] = useState("");
  const [confirm, setConfirm] = useState(false);
  const change = useAction((r, x: number) => r.money.addToGoal(goal.id, x), ["money"]);
  const remove = useAction((r) => r.money.deleteGoal(goal.id), ["money"]);
  const progress = goalProgress(goal);
  const blocks = 16;
  const filled = Math.round(progress * blocks);
  const apply = (sign: 1 | -1) => {
    const n = parseAmount(amount);
    change.mutate(sign * n, { onSuccess: () => setAmount("") });
  };
  return (
    <article className="card neon flex flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-bold">
          <span className="text-2xl" aria-hidden="true">
            {goal.emoji}
          </span>
          {goal.name}
        </h3>
        <IconButton label={t.deleteGoal} onClick={() => setConfirm(true)}>
          <Trash2 size={14} />
        </IconButton>
      </div>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div>
          <p className="text-text-muted">{t.target}</p>
          <p className="font-bold">{formatMoney(goal.target, currency)}</p>
        </div>
        <div>
          <p className="text-text-muted">{t.saved2}</p>
          <p className="font-bold">{formatMoney(goal.saved, currency)}</p>
        </div>
      </div>
      <div
        role="progressbar"
        aria-label={goal.name}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        className="flex items-center gap-1"
      >
        {Array.from({ length: blocks }, (_, i) => (
          <span
            key={i}
            className="h-4 flex-1 rounded-[5px]"
            style={{
              background:
                i < filled
                  ? "linear-gradient(180deg, var(--primary), var(--secondary))"
                  : "var(--surface-elevated)",
            }}
          />
        ))}
        <span className="ml-2 text-sm font-extrabold">{Math.round(progress * 100)}%</span>
      </div>
      {progress >= 1 ? <p className="text-sm font-semibold text-success">🎉 {t.reached}</p> : null}
      {goal.deadline ? (
        <p className="text-xs text-text-muted">
          {t.deadline}: {formatShortDate(goal.deadline)}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Input
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="100000"
          aria-label={t.addMoney}
        />
        <Button size="sm" variant="primary" onClick={() => apply(1)} disabled={!amount}>
          {t.addMoney}
        </Button>
        <Button size="sm" onClick={() => apply(-1)} disabled={!amount}>
          {t.takeOut}
        </Button>
      </div>
      {change.error ? (
        <p role="alert" className="text-xs text-danger">
          {errorText(change.error)}
        </p>
      ) : null}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t.deleteGoal}
        description={t.deleteGoalBody}
        confirmLabel={c.actions.delete}
        onConfirm={() => remove.mutate(undefined)}
      />
    </article>
  );
}

function GoalDialog({ onClose }: { onClose: () => void }) {
  const t = useMessages(m);
  const c = useMessages(common);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("👜");
  const [target, setTarget] = useState("");
  const [deadline, setDeadline] = useState("");
  const add = useAction(
    (r, x: { name: string; emoji: string; target: number; deadline: string | null }) =>
      r.money.addGoal(x),
    ["money"],
  );
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={t.newGoal}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate(
            { name, emoji, target: parseAmount(target), deadline: deadline || null },
            { onSuccess: onClose },
          );
        }}
      >
        <div className="grid grid-cols-[1fr_80px] gap-3">
          <Field label={t.name}>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="New Handbag"
              maxLength={40}
              autoFocus
            />
          </Field>
          <Field label={t.emoji}>
            <Input
              value={emoji}
              onChange={(e) => setEmoji(e.target.value)}
              maxLength={4}
              className="text-center"
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.goal}>
            <Input
              inputMode="decimal"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="2500000"
            />
          </Field>
          <Field label={`${t.deadline} (${c.optional})`}>
            <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </Field>
        </div>
        {add.error ? (
          <p role="alert" className="text-sm text-danger">
            {errorText(add.error)}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>{c.actions.cancel}</Button>
          <Button type="submit" variant="primary">
            {c.actions.add}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function Recurring() {
  const t = useMessages(m);
  const c = useMessages(common);
  const { currency } = useSettingsValue();
  const { data: money } = useMoney();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const toggle = useAction(
    (r, x: { id: string; active: boolean }) => r.money.setRecurringActive(x.id, x.active),
    ["money"],
  );
  const remove = useAction((r, id: string) => r.money.deleteRecurring(id), ["money"]);
  if (!money) return null;
  const byId = new Map(money.categories.map((cat) => [cat.id, cat]));
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button onClick={() => setCreating(true)}>
          <Plus size={16} aria-hidden="true" />
          {t.newRecurring}
        </Button>
      </div>
      {money.recurring.length === 0 ? (
        <EmptyState
          icon={<Repeat size={20} />}
          title={t.recurringEmpty}
          description={t.recurringEmptyBody}
        />
      ) : (
        <ul className="card flex flex-col p-3">
          {money.recurring.map((rule) => {
            const cat = byId.get(rule.categoryId);
            return (
              <li key={rule.id} className="flex items-center gap-3 rounded-2xl px-2 py-2">
                <span
                  className="chip flex h-9 w-9 items-center justify-center rounded-xl text-lg"
                  aria-hidden="true"
                >
                  {cat?.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{rule.title}</p>
                  <p className="text-xs text-text-muted">
                    {rule.frequency === "monthly"
                      ? t.monthlyOn(rule.day)
                      : t.weeklyOn(c.weekdaysLong[rule.day] ?? "")}
                    {rule.active ? "" : ` · ${t.paused}`}
                  </p>
                </div>
                <span className="font-bold">
                  {rule.type === "income" ? "+" : "−"}
                  {formatMoney(rule.amount, currency)}
                </span>
                <IconButton
                  label={rule.active ? t.pause : t.resume}
                  onClick={() => toggle.mutate({ id: rule.id, active: !rule.active })}
                >
                  {rule.active ? <Pause size={14} /> : <Play size={14} />}
                </IconButton>
                <IconButton label={t.deleteRecurring} onClick={() => setDeleting(rule.id)}>
                  <Trash2 size={14} />
                </IconButton>
              </li>
            );
          })}
        </ul>
      )}
      {creating ? <RecurringDialog onClose={() => setCreating(false)} currency={currency} /> : null}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t.deleteRecurring}
        description={t.deleteRecurringBody}
        confirmLabel={c.actions.delete}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </div>
  );
}

function RecurringDialog({ onClose, currency }: { onClose: () => void; currency: Currency }) {
  const t = useMessages(m);
  const tx = useMessages(txMessages);
  const c = useMessages(common);
  const today = useToday();
  const { data: money } = useMoney();
  const [title, setTitle] = useState("");
  const [type, setType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<"monthly" | "weekly">("monthly");
  const [day, setDay] = useState(Number(today.slice(8, 10)));
  const [startDate, setStartDate] = useState(today);
  const categories = (money?.categories ?? []).filter((cat) => cat.type === type && !cat.archived);
  const [categoryId, setCategoryId] = useState("");
  const selected = categories.some((cat) => cat.id === categoryId)
    ? categoryId
    : (categories[0]?.id ?? "");
  const add = useAction(
    (r, x: Parameters<typeof r.money.addRecurring>[0]) =>
      r.money.addRecurring(x).then(() => r.money.applyRecurring(today)),
    ["money"],
  );
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={t.newRecurring}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate(
            {
              title,
              type,
              amount: parseAmount(amount),
              categoryId: selected,
              frequency,
              day,
              startDate,
            },
            { onSuccess: onClose },
          );
        }}
      >
        <SegmentedControl
          label={tx.type}
          stretch
          value={type}
          onChange={setType}
          options={[
            { value: "expense", label: tx.expense },
            { value: "income", label: tx.income },
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.name}>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Spotify"
              maxLength={40}
              autoFocus
            />
          </Field>
          <Field label={`${tx.amount} (${currency})`}>
            <Input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="59000"
            />
          </Field>
        </div>
        <Field label={tx.category}>
          <Select value={selected} onChange={(e) => setCategoryId(e.target.value)}>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.emoji} {categoryName(cat)}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.every}>
            <Select
              value={frequency}
              onChange={(e) => {
                const f = e.target.value === "weekly" ? "weekly" : "monthly";
                setFrequency(f);
                setDay(f === "weekly" ? 1 : 1);
              }}
            >
              <option value="monthly">{t.monthly}</option>
              <option value="weekly">{t.weekly}</option>
            </Select>
          </Field>
          {frequency === "monthly" ? (
            <Field label={t.dayOfMonth}>
              <Input
                type="number"
                min={1}
                max={31}
                value={day}
                onChange={(e) => setDay(Number(e.target.value))}
              />
            </Field>
          ) : (
            <Field label={t.weekday}>
              <Select value={String(day)} onChange={(e) => setDay(Number(e.target.value))}>
                {c.weekdaysLong.map((name, i) => (
                  <option key={name} value={String(i)}>
                    {name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </div>
        <Field label={t.starts}>
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </Field>
        {add.error ? (
          <p role="alert" className="text-sm text-danger">
            {errorText(add.error)}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>{c.actions.cancel}</Button>
          <Button type="submit" variant="primary">
            {c.actions.add}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
