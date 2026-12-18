import { useState } from "react";
import { Link } from "react-router";
import { ArrowRight, Plus } from "lucide-react";
import {
  useCloset,
  useKitchen,
  useMoments,
  useMoney,
  useProfile,
  useSettingsValue,
  useWellness,
} from "@/hooks/data";
import { todaysSchedule, routineProgress, waterStreak } from "@/domain/wellness";
import { budgetStatuses, dailyAllowance, noSpendDays } from "@/domain/money";
import { monthOf } from "@/domain/calendar-date";
import { Button } from "@/components/ui/primitives";
import { Meter, Page, Photo, SectionTitle, Sparkle, StatTile } from "@/components/ui/luvie";
import { useNow } from "@/features/shared";
import { WaterCard, REMINDER_EMOJI } from "@/features/wellness/WellnessPage";
import { TransactionDialog } from "@/features/money/TransactionDialog";
import { OutfitPreview } from "@/features/closet/ClosetPage";
import { mealsOn } from "@/features/kitchen/KitchenPage";
import { formatLongDate, formatMoney, greetingFor } from "@/lib/format";
import { toLocalDateString } from "@/domain/calendar-date";
import { cn } from "@/lib/cn";
import { defineMessages } from "@/i18n/core";
import { useMessages } from "@/i18n/react";
import { common } from "@/i18n/common";

const m = defineMessages({
  en: {
    today: "Today",
    nothingToday: "No reminders today. Add a few gentle ones in Wellness ♡",
    routine: (done: number, total: number) => `Routine: ${String(done)} of ${String(total)} done`,
    manage: "Open",
    money: "Money",
    spentToday: "Spent today",
    leftToday: "Left for today",
    noBudget: "Set a monthly budget to see what's left each day.",
    addExpense: "Add spending",
    outfit: "Outfit",
    noOutfit: "No outfit planned for today.",
    planOutfit: "Pick today's outfit",
    meals: "Meals",
    noMeals: "Nothing planned yet.",
    planMeals: "Plan meals",
    moments: "Moments",
    noMoments: "Capture something lovely today.",
    friendsLater: "Friends' moments will appear here once sharing is available.",
    capture: "Capture",
    wins: "Little wins",
    waterStreak: (n: number) => `${String(n)}-day water streak`,
    noSpend: (n: number) => `${String(n)} no-spend days this month`,
    budgetOk: "Within this month's budget",
    winsEmpty: "Every small step counts. You're doing great ♡",
  },
  vi: {
    today: "Hôm nay",
    nothingToday: "Hôm nay chưa có lời nhắc. Thêm vài lời nhắc nhẹ nhàng ở mục Sức khỏe nha ♡",
    routine: (done: number, total: number) => `Thói quen: xong ${String(done)}/${String(total)}`,
    manage: "Mở",
    money: "Chi tiêu",
    spentToday: "Đã chi hôm nay",
    leftToday: "Còn cho hôm nay",
    noBudget: "Đặt ngân sách tháng để biết mỗi ngày còn bao nhiêu.",
    addExpense: "Thêm chi tiêu",
    outfit: "Outfit",
    noOutfit: "Hôm nay chưa chọn outfit.",
    planOutfit: "Chọn outfit hôm nay",
    meals: "Bữa ăn",
    noMeals: "Chưa lên thực đơn.",
    planMeals: "Lên thực đơn",
    moments: "Khoảnh khắc",
    noMoments: "Lưu lại một điều xinh xắn hôm nay nha.",
    friendsLater: "Khoảnh khắc của bạn bè sẽ hiện ở đây khi có tính năng chia sẻ.",
    capture: "Chụp",
    wins: "Thành tích nhỏ",
    waterStreak: (n: number) => `${String(n)} ngày uống đủ nước`,
    noSpend: (n: number) => `${String(n)} ngày không tiêu trong tháng`,
    budgetOk: "Vẫn trong ngân sách tháng này",
    winsEmpty: "Mỗi bước nhỏ đều đáng giá. Bạn đang làm rất tốt ♡",
  },
});

/** Home: the user's day in one screen, drawn from every module. */
export function HomePage() {
  const now = useNow();
  const today = toLocalDateString(now);
  const { data: profile } = useProfile();
  return (
    <Page>
      <header className="relative">
        <Sparkle className="-top-1 left-64" />
        <h1 className="text-3xl font-extrabold tracking-tight">
          {greetingFor(now)}
          {profile ? (
            <>
              , <span className="text-candy">{profile.nickname}</span>
            </>
          ) : null}{" "}
          <span className="text-primary" aria-hidden="true">
            ♡
          </span>
        </h1>
        <p className="mt-1 text-sm font-medium text-text-secondary capitalize">
          {formatLongDate(today)}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <TodayCard now={now} />
        <WaterCard compact />
        <MoneyCard today={today} />
        <OutfitCard today={today} />
        <MealsCard today={today} />
        <MomentsCard />
        <WinsCard today={today} />
      </div>
    </Page>
  );
}

function CardLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="btn btn-ghost btn-sm" aria-label={label}>
      <ArrowRight size={14} aria-hidden="true" />
    </Link>
  );
}

function TodayCard({ now }: { now: Date }) {
  const t = useMessages(m);
  const { data } = useWellness();
  if (!data) return <section className="card p-5 lg:col-span-2" />;
  const items = todaysSchedule(data.reminders, now);
  const today = toLocalDateString(now);
  const routine = routineProgress(data.habits, data.habitChecks, today);
  return (
    <section className="card neon p-5 lg:col-span-2">
      <SectionTitle action={<CardLink to="/wellness" label={`${t.manage}: ${t.today}`} />}>
        {t.today}
      </SectionTitle>
      {items.length === 0 ? (
        <p className="text-sm text-text-secondary">{t.nothingToday}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {items.slice(0, 8).map((item) => (
            <li
              key={`${item.reminderId}-${item.time}`}
              className={cn(
                "chip flex items-center gap-3 rounded-2xl px-3 py-2",
                item.past && "opacity-60",
              )}
            >
              <span className="text-xl" aria-hidden="true">
                {REMINDER_EMOJI[item.kind]}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{item.title}</span>
              <span className="text-sm font-bold tabular-nums">{item.time}</span>
            </li>
          ))}
        </ul>
      )}
      {routine.total > 0 ? (
        <div className="mt-4 flex flex-col gap-1.5">
          <p className="text-xs font-medium text-text-secondary">
            {t.routine(routine.done, routine.total)}
          </p>
          <Meter
            value={routine.done / routine.total}
            label={t.routine(routine.done, routine.total)}
          />
        </div>
      ) : null}
    </section>
  );
}

function MoneyCard({ today }: { today: string }) {
  const t = useMessages(m);
  const { currency } = useSettingsValue();
  const { data } = useMoney();
  const [adding, setAdding] = useState(false);
  if (!data) return <section className="card p-5" />;
  const overall = data.budgets.find((b) => b.categoryId === null);
  const allowance = dailyAllowance(overall, data.transactions, today);
  const status = budgetStatuses(data.budgets, data.transactions, monthOf(today)).find(
    (s) => s.budget.categoryId === null,
  );
  const spentToday = data.transactions
    .filter((x) => x.type === "expense" && x.date === today)
    .reduce((s, x) => s + x.amount, 0);
  return (
    <section className="card p-5">
      <SectionTitle action={<CardLink to="/money" label={`${t.manage}: ${t.money}`} />}>
        {t.money}
      </SectionTitle>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2">
          <StatTile emoji="🛍️" label={t.spentToday} value={formatMoney(spentToday, currency)} />
          {allowance ? (
            <StatTile
              emoji="🎀"
              label={t.leftToday}
              value={formatMoney(Math.max(0, allowance.allowance - spentToday), currency)}
            />
          ) : null}
        </div>
        {status ? (
          <Meter value={status.ratio} label={t.money} over={status.ratio > 1} />
        ) : (
          <p className="text-xs text-text-muted">{t.noBudget}</p>
        )}
        <Button size="sm" variant="primary" onClick={() => setAdding(true)}>
          <Plus size={14} aria-hidden="true" />
          {t.addExpense}
        </Button>
      </div>
      {adding ? <TransactionDialog open onOpenChange={setAdding} /> : null}
    </section>
  );
}

function OutfitCard({ today }: { today: string }) {
  const t = useMessages(m);
  const { data } = useCloset();
  if (!data) return <section className="card p-5" />;
  const planned = data.plan.find((p) => p.day === today);
  const outfit = planned ? data.outfits.find((o) => o.id === planned.outfitId) : undefined;
  return (
    <section className="card p-5">
      <SectionTitle
        action={<CardLink to="/closet?tab=calendar" label={`${t.manage}: ${t.outfit}`} />}
      >
        {t.outfit}
      </SectionTitle>
      {outfit ? (
        <div className="flex flex-col gap-2">
          <OutfitPreview outfit={outfit} items={data.items} />
          <p className="text-sm font-semibold">{outfit.name}</p>
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-text-secondary">{t.noOutfit}</p>
          <Link to="/closet?tab=outfits" className="btn btn-secondary btn-sm">
            {t.planOutfit}
          </Link>
        </div>
      )}
    </section>
  );
}

function MealsCard({ today }: { today: string }) {
  const t = useMessages(m);
  const c = useMessages(common);
  const { data } = useKitchen();
  if (!data) return <section className="card p-5" />;
  const meals = mealsOn(data.mealPlan, data.recipes, today).filter((x) => x.label);
  return (
    <section className="card p-5">
      <SectionTitle
        action={<CardLink to="/kitchen?tab=planner" label={`${t.manage}: ${t.meals}`} />}
      >
        {t.meals}
      </SectionTitle>
      {meals.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-text-secondary">{t.noMeals}</p>
          <Link to="/kitchen?tab=planner" className="btn btn-secondary btn-sm">
            {t.planMeals}
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {meals.map((x) => (
            <li key={x.meal} className="chip flex flex-col rounded-2xl px-3 py-2">
              <span className="text-[11px] font-bold text-text-muted uppercase">
                {c.meals[x.meal]}
              </span>
              <span className="truncate text-sm font-semibold">{x.label}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MomentsCard() {
  const t = useMessages(m);
  const { data } = useMoments();
  const latest = (data ?? []).slice(0, 3);
  return (
    <section className="card p-5">
      <SectionTitle action={<CardLink to="/moments" label={`${t.manage}: ${t.moments}`} />}>
        {t.moments}
      </SectionTitle>
      {latest.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-text-secondary">{t.noMoments}</p>
          <Link to="/moments" className="btn btn-secondary btn-sm">
            📸 {t.capture}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {latest.map((x) => (
            <Photo
              key={x.id}
              name={x.photo}
              alt={x.caption}
              className="aspect-square w-full rounded-2xl"
            />
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-text-muted">{t.friendsLater}</p>
    </section>
  );
}

function WinsCard({ today }: { today: string }) {
  const t = useMessages(m);
  const { data: wellness } = useWellness();
  const { data: money } = useMoney();
  const wins: string[] = [];
  if (wellness) {
    const streak = waterStreak(wellness.water, wellness.waterGoalMl, today);
    if (streak > 0) wins.push(`💧 ${t.waterStreak(streak)}`);
  }
  if (money) {
    const days = noSpendDays(money.transactions, today);
    if (days > 0) wins.push(`🌷 ${t.noSpend(days)}`);
    const overall = budgetStatuses(money.budgets, money.transactions, monthOf(today)).find(
      (s) => s.budget.categoryId === null,
    );
    if (overall && overall.ratio <= 1) wins.push(`🎀 ${t.budgetOk}`);
  }
  return (
    <section className="card p-5 lg:col-span-2">
      <SectionTitle>{t.wins}</SectionTitle>
      {wins.length === 0 ? (
        <p className="text-sm text-text-secondary">{t.winsEmpty}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {wins.map((w) => (
            <li key={w} className="chip rounded-full px-3 py-1.5 text-sm font-medium">
              {w}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
