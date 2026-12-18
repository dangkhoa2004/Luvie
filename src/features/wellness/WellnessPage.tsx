import { useState } from "react";
import { Bell, Droplets, Pencil, Plus, Trash2, Undo2 } from "lucide-react";
import {
  REMINDER_KINDS,
  habitStreak,
  habitsFor,
  routineProgress,
  waterOn,
  waterStreak,
  type Reminder,
  type ReminderKind,
  type ReminderSchedule,
} from "@/domain/wellness";
import { useAction, useWellness } from "@/hooks/data";
import {
  Button,
  Checkbox,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Field,
  IconButton,
  Input,
  SegmentedControl,
  Switch,
} from "@/components/ui/primitives";
import { ChipGroup, Page, ProgressRing, SectionTitle } from "@/components/ui/luvie";
import { ModuleHeader, Tabs, useTab, useToday } from "@/features/shared";
import { formatNumber, formatShortDate } from "@/lib/format";
import { defineMessages } from "@/i18n/core";
import { useMessages } from "@/i18n/react";
import { common, errorText } from "@/i18n/common";

export const REMINDER_EMOJI: Readonly<Record<ReminderKind, string>> = {
  water: "💧",
  meal: "🍓",
  exercise: "🏃‍♀️",
  stretch: "🧘‍♀️",
  sleep: "🌙",
  vitamins: "💊",
  skincare: "🧴",
  custom: "🎀",
};

const m = defineMessages({
  en: {
    title: "Wellness",
    subtitle: "Gentle everyday habits. Lifestyle tracking only, not medical advice.",
    tabs: { today: "Today", reminders: "Reminders" },
    water: "Drink water",
    goal: "Goal",
    today: "Today",
    ml: (n: string) => `${n} ml`,
    undo: "Undo last glass",
    waterGoal: "Daily goal (ml)",
    waterDone: "Goal reached. Your body says thanks ♡",
    waterMore: "A little more water before the day ends? ♡",
    streak: (n: number) => `${String(n)}-day hydration streak`,
    routine: "Today's routine",
    routineEmpty: "No routine yet",
    routineEmptyBody: "Add small things you like to do: skincare, vitamins, a stretch.",
    newHabit: "New routine item",
    name: "Name",
    emoji: "Emoji",
    days: "Days",
    everyDay: "Every day (leave all off)",
    remove: "Remove",
    habitStreak: (n: number) => `${String(n)} days in a row`,
    progress: (done: number, total: number) => `${String(done)} of ${String(total)} done`,
    remindersEmpty: "No reminders yet",
    remindersEmptyBody: "Water, meals, a workout or skincare: Luvie can give you a friendly nudge.",
    newReminder: "New reminder",
    editReminder: "Edit reminder",
    kind: "Kind",
    repeat: "Repeat",
    once: "Once",
    daily: "Daily",
    weekdays: "Weekdays",
    interval: "Interval",
    date: "Date",
    time: "Time",
    every: "Every (minutes)",
    from: "From",
    until: "Until",
    on: "On",
    enable: "Turn on",
    deleteReminder: "Delete this reminder?",
    deleteBody: "You will no longer be reminded.",
    describeOnce: (date: string, time: string) => `${date} at ${time}`,
    describeDaily: (time: string) => `Every day at ${time}`,
    describeWeekdays: (days: string, time: string) => `${days} at ${time}`,
    describeInterval: (every: number, from: string, to: string) =>
      `Every ${String(every)} min, ${from}–${to}`,
    note: "Reminders arrive while Luvie is open or in the tray. You can turn wellness notifications off in Settings.",
  },
  vi: {
    title: "Sức khỏe",
    subtitle: "Những thói quen nhỏ mỗi ngày. Chỉ để theo dõi lối sống, không phải lời khuyên y tế.",
    tabs: { today: "Hôm nay", reminders: "Lời nhắc" },
    water: "Uống nước",
    goal: "Mục tiêu",
    today: "Hôm nay",
    ml: (n: string) => `${n} ml`,
    undo: "Hoàn tác ly vừa rồi",
    waterGoal: "Mục tiêu mỗi ngày (ml)",
    waterDone: "Đủ nước rồi. Cơ thể cảm ơn bạn ♡",
    waterMore: "Thêm chút nước trước khi hết ngày nha? ♡",
    streak: (n: number) => `${String(n)} ngày uống đủ nước liên tiếp`,
    routine: "Thói quen hôm nay",
    routineEmpty: "Chưa có thói quen nào",
    routineEmptyBody: "Thêm những việc nhỏ bạn thích làm: skincare, vitamin, giãn cơ.",
    newHabit: "Thói quen mới",
    name: "Tên",
    emoji: "Emoji",
    days: "Ngày",
    everyDay: "Mỗi ngày (để trống tất cả)",
    remove: "Bỏ",
    habitStreak: (n: number) => `${String(n)} ngày liên tiếp`,
    progress: (done: number, total: number) => `Xong ${String(done)}/${String(total)}`,
    remindersEmpty: "Chưa có lời nhắc",
    remindersEmptyBody:
      "Uống nước, bữa ăn, tập luyện hay skincare: Luvie sẽ nhắc bạn thật nhẹ nhàng.",
    newReminder: "Lời nhắc mới",
    editReminder: "Sửa lời nhắc",
    kind: "Loại",
    repeat: "Lặp lại",
    once: "Một lần",
    daily: "Hằng ngày",
    weekdays: "Theo thứ",
    interval: "Theo khoảng",
    date: "Ngày",
    time: "Giờ",
    every: "Mỗi (phút)",
    from: "Từ",
    until: "Đến",
    on: "Vào",
    enable: "Bật",
    deleteReminder: "Xóa lời nhắc này?",
    deleteBody: "Bạn sẽ không được nhắc nữa.",
    describeOnce: (date: string, time: string) => `${date} lúc ${time}`,
    describeDaily: (time: string) => `Mỗi ngày lúc ${time}`,
    describeWeekdays: (days: string, time: string) => `${days} lúc ${time}`,
    describeInterval: (every: number, from: string, to: string) =>
      `Mỗi ${String(every)} phút, ${from}–${to}`,
    note: "Lời nhắc đến khi Luvie đang mở hoặc ở khay hệ thống. Có thể tắt thông báo sức khỏe trong Cài đặt.",
  },
});

const TABS = ["today", "reminders"] as const;

export function WellnessPage() {
  const t = useMessages(m);
  const [tab, setTab] = useTab(TABS, "today");
  return (
    <Page>
      <ModuleHeader emoji="🌸" title={t.title} subtitle={t.subtitle} />
      <Tabs
        label={t.title}
        value={tab}
        onChange={setTab}
        tabs={TABS.map((v) => ({ value: v, label: t.tabs[v] }))}
      />
      {tab === "today" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_1fr]">
          <WaterCard />
          <RoutineCard />
        </div>
      ) : (
        <Reminders />
      )}
    </Page>
  );
}

export function WaterCard({ compact = false }: { compact?: boolean }) {
  const t = useMessages(m);
  const c = useMessages(common);
  const today = useToday();
  const { data } = useWellness();
  const add = useAction((r, ml: number) => r.wellness.addWater(ml), ["wellness"]);
  const undo = useAction((r) => r.wellness.undoWater(), ["wellness"]);
  const setGoal = useAction((r, ml: number) => r.wellness.setWaterGoal(ml), ["wellness"]);
  const [goalText, setGoalText] = useState<string | null>(null);
  if (!data) return null;
  const drunk = waterOn(data.water, today);
  const goal = data.waterGoalMl;
  const streak = waterStreak(data.water, goal, today);
  return (
    <section className="card neon flex flex-col items-center gap-4 p-5 text-center">
      <SectionTitle>{t.water}</SectionTitle>
      <ProgressRing value={drunk / goal} label={t.water} size={compact ? 120 : 160}>
        <Droplets size={18} className="text-primary" aria-hidden="true" />
        <span className="text-xl font-extrabold">{formatNumber(drunk)}</span>
        <span className="text-xs text-text-muted">/ {t.ml(formatNumber(goal))}</span>
      </ProgressRing>
      <p className="text-sm text-text-secondary" aria-live="polite">
        {drunk >= goal ? t.waterDone : t.waterMore}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button variant="primary" onClick={() => add.mutate(250)}>
          + 250 ml
        </Button>
        <Button onClick={() => add.mutate(500)}>+ 500 ml</Button>
        <IconButton label={t.undo} onClick={() => undo.mutate(undefined)} disabled={drunk === 0}>
          <Undo2 size={16} />
        </IconButton>
      </div>
      {streak > 1 ? (
        <p className="text-xs font-semibold text-text-secondary">💧 {t.streak(streak)}</p>
      ) : null}
      {!compact ? (
        <form
          className="flex w-full items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (goalText !== null)
              setGoal.mutate(Math.round(Number(goalText)), { onSuccess: () => setGoalText(null) });
          }}
        >
          <Field
            label={t.waterGoal}
            className="flex-1 text-left"
            error={setGoal.error ? errorText(setGoal.error) : undefined}
          >
            <Input
              type="number"
              min={250}
              max={6000}
              step={50}
              value={goalText ?? String(goal)}
              onChange={(e) => setGoalText(e.target.value)}
            />
          </Field>
          <Button type="submit" disabled={goalText === null}>
            {c.actions.save}
          </Button>
        </form>
      ) : null}
    </section>
  );
}

export function RoutineCard() {
  const t = useMessages(m);
  const today = useToday();
  const { data } = useWellness();
  const toggle = useAction(
    (r, x: { habitId: string; done: boolean }) => r.wellness.toggleHabit(x.habitId, today, x.done),
    ["wellness"],
  );
  const archive = useAction((r, id: string) => r.wellness.archiveHabit(id), ["wellness"]);
  const [creating, setCreating] = useState(false);
  if (!data) return null;
  const habits = habitsFor(data.habits, today);
  const done = new Set(data.habitChecks.filter((c) => c.day === today).map((c) => c.habitId));
  const progress = routineProgress(data.habits, data.habitChecks, today);
  return (
    <section className="card p-5">
      <SectionTitle
        action={
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus size={14} aria-hidden="true" />
            {t.newHabit}
          </Button>
        }
      >
        {t.routine}
      </SectionTitle>
      {habits.length === 0 ? (
        <EmptyState
          icon={<span aria-hidden="true">🧴</span>}
          title={t.routineEmpty}
          description={t.routineEmptyBody}
        />
      ) : (
        <>
          <p className="mb-3 text-sm text-text-secondary">
            {t.progress(progress.done, progress.total)}
          </p>
          <ul className="flex flex-col gap-1.5">
            {habits.map((h) => {
              const streak = habitStreak(data.habitChecks, h.id, today);
              return (
                <li key={h.id} className="chip flex items-center gap-3 rounded-2xl px-3 py-2.5">
                  <Checkbox
                    round
                    checked={done.has(h.id)}
                    onCheckedChange={(v) => toggle.mutate({ habitId: h.id, done: v })}
                    label={h.name}
                  />
                  <span className="text-lg" aria-hidden="true">
                    {h.emoji}
                  </span>
                  <span
                    className={
                      done.has(h.id)
                        ? "flex-1 text-sm text-text-muted line-through"
                        : "flex-1 text-sm font-medium"
                    }
                  >
                    {h.name}
                  </span>
                  {streak > 1 ? (
                    <span className="text-xs text-text-muted">✨ {t.habitStreak(streak)}</span>
                  ) : null}
                  <IconButton label={t.remove} onClick={() => archive.mutate(h.id)}>
                    <Trash2 size={14} />
                  </IconButton>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {creating ? <HabitDialog onClose={() => setCreating(false)} /> : null}
    </section>
  );
}

function HabitDialog({ onClose }: { onClose: () => void }) {
  const t = useMessages(m);
  const c = useMessages(common);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🧴");
  const [days, setDays] = useState<string[]>([]);
  const add = useAction(
    (r, x: { name: string; emoji: string; days: number[] }) => r.wellness.addHabit(x),
    ["wellness"],
  );
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={t.newHabit}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate({ name, emoji, days: days.map(Number) }, { onSuccess: onClose });
        }}
      >
        <div className="grid grid-cols-[1fr_80px] gap-3">
          <Field label={t.name}>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Skincare"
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
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-text-secondary">{t.days}</span>
          <ChipGroup
            label={t.days}
            value={days}
            onChange={setDays}
            options={c.weekdaysShort.map((d, i) => ({ value: String(i), label: d }))}
          />
          <span className="text-xs text-text-muted">{t.everyDay}</span>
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

export function describeSchedule(
  s: ReminderSchedule,
  t: (typeof m)["en"],
  weekdays: readonly string[],
): string {
  switch (s.kind) {
    case "once":
      return t.describeOnce(formatShortDate(s.date), s.time);
    case "daily":
      return t.describeDaily(s.time);
    case "weekdays":
      return t.describeWeekdays(s.days.map((d) => weekdays[d] ?? "").join(", "), s.time);
    case "interval":
      return t.describeInterval(s.everyMinutes, s.from, s.to);
  }
}

function Reminders() {
  const t = useMessages(m);
  const c = useMessages(common);
  const { data } = useWellness();
  const [editing, setEditing] = useState<Reminder | "new" | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const toggle = useAction(
    (r, x: { id: string; enabled: boolean }) => r.wellness.setReminderEnabled(x.id, x.enabled),
    ["wellness"],
  );
  const remove = useAction((r, id: string) => r.wellness.deleteReminder(id), ["wellness"]);
  if (!data) return null;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button onClick={() => setEditing("new")}>
          <Plus size={16} aria-hidden="true" />
          {t.newReminder}
        </Button>
      </div>
      {data.reminders.length === 0 ? (
        <EmptyState
          icon={<Bell size={20} />}
          title={t.remindersEmpty}
          description={t.remindersEmptyBody}
        />
      ) : (
        <ul className="card flex flex-col p-3">
          {data.reminders.map((r) => (
            <li key={r.id} className="flex items-center gap-3 rounded-2xl px-2 py-2.5">
              <span
                className="chip flex h-10 w-10 items-center justify-center rounded-xl text-lg"
                aria-hidden="true"
              >
                {REMINDER_EMOJI[r.kind]}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={
                    r.enabled
                      ? "truncate text-sm font-semibold"
                      : "truncate text-sm font-semibold text-text-muted"
                  }
                >
                  {r.title}
                </p>
                <p className="truncate text-xs text-text-muted">
                  {describeSchedule(r.schedule, t, c.weekdaysShort)}
                </p>
              </div>
              <Switch
                checked={r.enabled}
                onCheckedChange={(v) => toggle.mutate({ id: r.id, enabled: v })}
                label={`${t.enable}: ${r.title}`}
              />
              <IconButton label={t.editReminder} onClick={() => setEditing(r)}>
                <Pencil size={14} />
              </IconButton>
              <IconButton label={t.deleteReminder} onClick={() => setDeleting(r.id)}>
                <Trash2 size={14} />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-text-muted">{t.note}</p>
      {editing ? (
        <ReminderDialog
          key={editing === "new" ? "new" : editing.id}
          editing={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t.deleteReminder}
        description={t.deleteBody}
        confirmLabel={c.actions.delete}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </div>
  );
}

const DEFAULT_TIMES: Readonly<Record<ReminderKind, string>> = {
  water: "10:00",
  meal: "12:00",
  exercise: "17:30",
  stretch: "15:00",
  sleep: "23:00",
  vitamins: "08:30",
  skincare: "22:30",
  custom: "09:00",
};

function ReminderDialog({ editing, onClose }: { editing: Reminder | null; onClose: () => void }) {
  const t = useMessages(m);
  const c = useMessages(common);
  const today = useToday();
  const [kind, setKind] = useState<ReminderKind>(editing?.kind ?? "water");
  const [title, setTitle] = useState(editing?.title ?? c.reminderKinds.water);
  const s = editing?.schedule;
  const [repeat, setRepeat] = useState<ReminderSchedule["kind"]>(s?.kind ?? "interval");
  const [time, setTime] = useState(s && "time" in s ? s.time : "10:00");
  const [date, setDate] = useState(s?.kind === "once" ? s.date : today);
  const [days, setDays] = useState<string[]>(
    s?.kind === "weekdays" ? s.days.map(String) : ["1", "2", "3", "4", "5"],
  );
  const [every, setEvery] = useState(s?.kind === "interval" ? s.everyMinutes : 120);
  const [from, setFrom] = useState(s?.kind === "interval" ? s.from : "08:00");
  const [to, setTo] = useState(s?.kind === "interval" ? s.to : "20:00");
  const save = useAction(
    (r, x: { title: string; kind: ReminderKind; schedule: ReminderSchedule }) =>
      editing
        ? r.wellness.updateReminder(editing.id, x)
        : r.wellness.addReminder(x).then(() => undefined),
    ["wellness"],
  );
  const schedule = (): ReminderSchedule => {
    switch (repeat) {
      case "once":
        return { kind: "once", date, time };
      case "daily":
        return { kind: "daily", time };
      case "weekdays":
        return { kind: "weekdays", days: days.map(Number), time };
      case "interval":
        return { kind: "interval", everyMinutes: every, from, to };
    }
  };
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={editing ? t.editReminder : t.newReminder}
      wide
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ title, kind, schedule: schedule() }, { onSuccess: onClose });
        }}
      >
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-text-secondary">{t.kind}</span>
          <ChipGroup
            single
            label={t.kind}
            value={[kind]}
            onChange={([k]) => {
              if (!k) return;
              const wasDefault = title === c.reminderKinds[kind];
              setKind(k);
              if (wasDefault) setTitle(c.reminderKinds[k]);
              if (!editing) {
                setRepeat(k === "water" ? "interval" : "daily");
                setTime(DEFAULT_TIMES[k]);
              }
            }}
            options={REMINDER_KINDS.map((k) => ({
              value: k,
              label: `${REMINDER_EMOJI[k]} ${c.reminderKinds[k]}`,
            }))}
          />
        </div>
        <Field label={t.name}>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} />
        </Field>
        <SegmentedControl
          label={t.repeat}
          stretch
          value={repeat}
          onChange={setRepeat}
          options={[
            { value: "once", label: t.once },
            { value: "daily", label: t.daily },
            { value: "weekdays", label: t.weekdays },
            { value: "interval", label: t.interval },
          ]}
        />
        {repeat === "interval" ? (
          <div className="grid grid-cols-3 gap-3">
            <Field label={t.every}>
              <Input
                type="number"
                min={15}
                step={15}
                value={every}
                onChange={(e) => setEvery(Number(e.target.value))}
              />
            </Field>
            <Field label={t.from}>
              <Input type="time" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label={t.until}>
              <Input type="time" value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {repeat === "once" ? (
              <Field label={t.date}>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </Field>
            ) : null}
            <Field label={t.time}>
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
          </div>
        )}
        {repeat === "weekdays" ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-text-secondary">{t.on}</span>
            <ChipGroup
              label={t.on}
              value={days}
              onChange={setDays}
              options={c.weekdaysShort.map((d, i) => ({ value: String(i), label: d }))}
            />
          </div>
        ) : null}
        {save.error ? (
          <p role="alert" className="text-sm text-danger">
            {errorText(save.error)}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>{c.actions.cancel}</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {c.actions.save}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
