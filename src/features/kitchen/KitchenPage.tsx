import { useMemo, useState } from "react";
import {
  ChefHat,
  Clock,
  Flame,
  Heart,
  Pencil,
  Plus,
  ShoppingBasket,
  Trash2,
  Users,
} from "lucide-react";
import {
  isQuick,
  MEALS,
  RECIPE_TAGS,
  type Meal,
  type PlannedMeal,
  type Recipe,
  type RecipeTag,
} from "@/domain/kitchen";
import { addDays, eachDay, startOfWeek } from "@/domain/calendar-date";
import { useAction, useKitchen } from "@/hooks/data";
import type { RecipeInput } from "@/infrastructure/repositories/kitchen-repository";
import {
  Button,
  Checkbox,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Field,
  IconButton,
  Input,
  Select,
  Textarea,
} from "@/components/ui/primitives";
import { ChipGroup, Page, SectionTitle } from "@/components/ui/luvie";
import { ModuleHeader, Tabs, useTab, useToday } from "@/features/shared";
import { formatShortDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import { defineMessages } from "@/i18n/core";
import { useMessages } from "@/i18n/react";
import { common, errorText } from "@/i18n/common";

const m = defineMessages({
  en: {
    title: "Kitchen",
    subtitle: "Your recipes, a weekly meal plan and the shopping list.",
    tabs: { recipes: "Recipes", planner: "Meal planner", shopping: "Shopping list" },
    filters: { all: "All", favorites: "Favorites", healthy: "Healthy", quick: "Quick meals" },
    filterLabel: "Show",
    search: "Search recipes",
    newRecipe: "New recipe",
    editRecipe: "Edit recipe",
    recipesEmpty: "Your recipe book is empty",
    recipesEmptyBody: "Save the dishes you love so they are one tap away.",
    noMatch: "No recipe matches this filter.",
    minutes: (n: number) => `${String(n)} min`,
    kcal: (n: number) => `~${String(n)} kcal (estimate)`,
    servings: (n: number) => `${String(n)} serving${n === 1 ? "" : "s"}`,
    name: "Name",
    emoji: "Emoji",
    time: "Time (minutes)",
    servingsLabel: "Servings",
    calories: "Calories (your estimate)",
    caloriesHint: "Leave empty if you are not sure. Luvie never guesses nutrition for you.",
    ingredients: "Ingredients",
    ingredientsHint: "One per line, amount after a dash: Chicken breast - 200 g",
    steps: "Steps",
    stepsHint: "One step per line.",
    tags: "Tags",
    favorite: "Favorite",
    unfavorite: "Remove from favorites",
    deleteRecipe: "Delete this recipe?",
    deleteBody: "Planned meals keep its name as a note.",
    startCooking: "Start cooking",
    step: (i: number, n: number) => `Step ${String(i)} of ${String(n)}`,
    next: "Next",
    previous: "Previous",
    finished: "Enjoy your meal ♡",
    noSteps: "This recipe has no steps yet.",
    week: (from: string, to: string) => `${from} – ${to}`,
    prevWeek: "Previous week",
    nextWeek: "Next week",
    plan: "Plan",
    choose: "Choose a recipe",
    orText: "…or write it",
    textPlaceholder: "Greek yogurt + strawberry",
    clear: "Clear",
    planFor: (meal: string, day: string) => `${meal} · ${day}`,
    addWeek: "Add this week's ingredients",
    added: (n: number) =>
      n === 0
        ? "Everything is already on the list."
        : `Added ${String(n)} item${n === 1 ? "" : "s"} ♡`,
    shoppingEmpty: "Your list is empty",
    shoppingEmptyBody: "Add items yourself or bring in the ingredients from your meal plan.",
    item: "Item",
    amount: "Amount",
    clearBought: "Clear bought items",
  },
  vi: {
    title: "Bếp",
    subtitle: "Công thức của bạn, thực đơn tuần và danh sách đi chợ.",
    tabs: { recipes: "Công thức", planner: "Thực đơn", shopping: "Đi chợ" },
    filters: { all: "Tất cả", favorites: "Yêu thích", healthy: "Healthy", quick: "Món nhanh" },
    filterLabel: "Hiển thị",
    search: "Tìm công thức",
    newRecipe: "Công thức mới",
    editRecipe: "Sửa công thức",
    recipesEmpty: "Sổ công thức còn trống",
    recipesEmptyBody: "Lưu những món bạn thích để lúc nào cũng sẵn sàng.",
    noMatch: "Không có công thức phù hợp.",
    minutes: (n: number) => `${String(n)} phút`,
    kcal: (n: number) => `~${String(n)} kcal (ước tính)`,
    servings: (n: number) => `${String(n)} phần`,
    name: "Tên món",
    emoji: "Emoji",
    time: "Thời gian (phút)",
    servingsLabel: "Số phần",
    calories: "Calo (bạn ước tính)",
    caloriesHint: "Để trống nếu chưa chắc. Luvie không tự đoán dinh dưỡng cho bạn.",
    ingredients: "Nguyên liệu",
    ingredientsHint: "Mỗi dòng một món, số lượng sau dấu gạch: Ức gà - 200 g",
    steps: "Các bước",
    stepsHint: "Mỗi dòng một bước.",
    tags: "Nhãn",
    favorite: "Yêu thích",
    unfavorite: "Bỏ yêu thích",
    deleteRecipe: "Xóa công thức này?",
    deleteBody: "Các bữa đã lên kế hoạch vẫn giữ tên món.",
    startCooking: "Bắt đầu nấu",
    step: (i: number, n: number) => `Bước ${String(i)}/${String(n)}`,
    next: "Tiếp",
    previous: "Trước",
    finished: "Chúc ngon miệng ♡",
    noSteps: "Công thức này chưa có bước nào.",
    week: (from: string, to: string) => `${from} – ${to}`,
    prevWeek: "Tuần trước",
    nextWeek: "Tuần sau",
    plan: "Lên món",
    choose: "Chọn công thức",
    orText: "…hoặc tự ghi",
    textPlaceholder: "Sữa chua Hy Lạp + dâu",
    clear: "Xóa",
    planFor: (meal: string, day: string) => `${meal} · ${day}`,
    addWeek: "Thêm nguyên liệu của tuần",
    added: (n: number) =>
      n === 0 ? "Mọi thứ đã có trong danh sách." : `Đã thêm ${String(n)} món ♡`,
    shoppingEmpty: "Danh sách còn trống",
    shoppingEmptyBody: "Tự thêm món hoặc lấy nguyên liệu từ thực đơn tuần.",
    item: "Món",
    amount: "Số lượng",
    clearBought: "Xóa món đã mua",
  },
});

const TABS = ["recipes", "planner", "shopping"] as const;

export function KitchenPage() {
  const t = useMessages(m);
  const [tab, setTab] = useTab(TABS, "recipes");
  return (
    <Page>
      <ModuleHeader emoji="🍓" title={t.title} subtitle={t.subtitle} />
      <Tabs
        label={t.title}
        value={tab}
        onChange={setTab}
        tabs={TABS.map((v) => ({ value: v, label: t.tabs[v] }))}
      />
      {tab === "recipes" && <Recipes />}
      {tab === "planner" && <Planner />}
      {tab === "shopping" && <Shopping />}
    </Page>
  );
}

type Filter = "all" | "favorites" | "healthy" | "quick";

function Recipes() {
  const t = useMessages(m);
  const { data } = useKitchen();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Recipe | "new" | null>(null);
  const [viewing, setViewing] = useState<Recipe | null>(null);
  const recipes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.recipes ?? [])
      .filter((r) => {
        if (filter === "favorites" && !r.favorite) return false;
        if (filter === "healthy" && !r.tags.includes("healthy")) return false;
        if (filter === "quick" && !isQuick(r)) return false;
        return (
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.ingredients.some((i) => i.name.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => Number(b.favorite) - Number(a.favorite) || a.name.localeCompare(b.name));
  }, [data, filter, query]);
  if (!data) return null;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <ChipGroup<Filter>
          single
          label={t.filterLabel}
          value={[filter]}
          onChange={([f]) => f && setFilter(f)}
          options={(["all", "favorites", "healthy", "quick"] as const).map((f) => ({
            value: f,
            label: t.filters[f],
          }))}
        />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.search}
          aria-label={t.search}
          className="max-w-60"
        />
        <Button variant="primary" onClick={() => setEditing("new")} className="ml-auto">
          <Plus size={16} aria-hidden="true" />
          {t.newRecipe}
        </Button>
      </div>
      {data.recipes.length === 0 ? (
        <EmptyState
          icon={<ChefHat size={20} />}
          title={t.recipesEmpty}
          description={t.recipesEmptyBody}
        />
      ) : recipes.length === 0 ? (
        <p className="text-sm text-text-secondary">{t.noMatch}</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {recipes.map((r) => (
            <RecipeCard key={r.id} recipe={r} onOpen={() => setViewing(r)} />
          ))}
        </div>
      )}
      {editing ? (
        <RecipeDialog
          key={editing === "new" ? "new" : editing.id}
          editing={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {viewing ? (
        <RecipeView
          key={viewing.id}
          recipe={data.recipes.find((r) => r.id === viewing.id) ?? viewing}
          onClose={() => setViewing(null)}
          onEdit={() => {
            setEditing(viewing);
            setViewing(null);
          }}
        />
      ) : null}
    </div>
  );
}

function RecipeMeta({ recipe }: { recipe: Recipe }) {
  const t = useMessages(m);
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-secondary">
      {recipe.minutes !== null ? (
        <span className="flex items-center gap-1">
          <Clock size={12} aria-hidden="true" />
          {t.minutes(recipe.minutes)}
        </span>
      ) : null}
      {recipe.calories !== null ? (
        <span className="flex items-center gap-1">
          <Flame size={12} aria-hidden="true" />
          {t.kcal(recipe.calories)}
        </span>
      ) : null}
      {recipe.servings !== null ? (
        <span className="flex items-center gap-1">
          <Users size={12} aria-hidden="true" />
          {t.servings(recipe.servings)}
        </span>
      ) : null}
    </div>
  );
}

function RecipeCard({ recipe, onOpen }: { recipe: Recipe; onOpen: () => void }) {
  const t = useMessages(m);
  const c = useMessages(common);
  const fav = useAction((r, v: boolean) => r.kitchen.setFavorite(recipe.id, v), ["kitchen"]);
  return (
    <article className="card relative flex flex-col gap-3 p-5">
      <button type="button" onClick={onOpen} className="flex flex-col gap-3 text-left">
        <span
          className="chip flex h-14 w-14 items-center justify-center rounded-2xl text-3xl"
          aria-hidden="true"
        >
          {recipe.emoji}
        </span>
        <h3 className="pr-8 text-base font-bold">{recipe.name}</h3>
        <RecipeMeta recipe={recipe} />
        {recipe.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {recipe.tags.map((tag) => (
              <span
                key={tag}
                className="chip rounded-full px-2 py-0.5 text-[11px] text-text-secondary"
              >
                {c.recipeTags[tag]}
              </span>
            ))}
          </div>
        ) : null}
      </button>
      <IconButton
        label={recipe.favorite ? t.unfavorite : t.favorite}
        onClick={() => fav.mutate(!recipe.favorite)}
        className="absolute top-4 right-4"
        aria-pressed={recipe.favorite}
      >
        <Heart
          size={16}
          className={recipe.favorite ? "animate-heart text-primary" : ""}
          fill={recipe.favorite ? "currentColor" : "none"}
        />
      </IconButton>
    </article>
  );
}

function RecipeView({
  recipe,
  onClose,
  onEdit,
}: {
  recipe: Recipe;
  onClose: () => void;
  onEdit: () => void;
}) {
  const t = useMessages(m);
  const c = useMessages(common);
  const [cooking, setCooking] = useState<number | null>(null);
  const [confirm, setConfirm] = useState(false);
  const remove = useAction((r) => r.kitchen.deleteRecipe(recipe.id), ["kitchen"]);
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={`${recipe.emoji} ${recipe.name}`}
      wide
    >
      {cooking === null ? (
        <div className="flex flex-col gap-5">
          <RecipeMeta recipe={recipe} />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <section>
              <SectionTitle>{t.ingredients}</SectionTitle>
              <ul className="flex flex-col gap-1 text-sm">
                {recipe.ingredients.map((i, idx) => (
                  <li key={idx} className="flex justify-between gap-2 border-b border-border py-1">
                    <span>{i.name}</span>
                    <span className="text-text-muted">{i.amount}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <SectionTitle>{t.steps}</SectionTitle>
              {recipe.steps.length === 0 ? (
                <p className="text-sm text-text-muted">{t.noSteps}</p>
              ) : (
                <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
                  {recipe.steps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ol>
              )}
            </section>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <div className="flex gap-2">
              <Button variant="danger" size="sm" onClick={() => setConfirm(true)}>
                <Trash2 size={14} aria-hidden="true" />
                {c.actions.delete}
              </Button>
              <Button size="sm" onClick={onEdit}>
                <Pencil size={14} aria-hidden="true" />
                {c.actions.edit}
              </Button>
            </div>
            <Button
              variant="primary"
              onClick={() => setCooking(0)}
              disabled={recipe.steps.length === 0}
            >
              <ChefHat size={16} aria-hidden="true" />
              {t.startCooking}
            </Button>
          </div>
        </div>
      ) : (
        <CookingMode
          steps={recipe.steps}
          index={cooking}
          onIndex={setCooking}
          onDone={() => setCooking(null)}
        />
      )}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t.deleteRecipe}
        description={t.deleteBody}
        confirmLabel={c.actions.delete}
        onConfirm={() => remove.mutate(undefined, { onSuccess: onClose })}
      />
    </Dialog>
  );
}

/** Big, one-step-at-a-time view for cooking with messy hands. */
function CookingMode({
  steps,
  index,
  onIndex,
  onDone,
}: {
  steps: string[];
  index: number;
  onIndex: (i: number) => void;
  onDone: () => void;
}) {
  const t = useMessages(m);
  const c = useMessages(common);
  const last = index >= steps.length;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-xs font-bold tracking-wide text-text-muted uppercase" aria-live="polite">
        {last ? t.finished : t.step(index + 1, steps.length)}
      </p>
      <p className="min-h-28 text-xl leading-relaxed font-semibold">
        {last ? "🍽️ ♡" : steps[index]}
      </p>
      <div className="flex justify-between gap-2">
        <Button onClick={() => (index === 0 ? onDone() : onIndex(index - 1))}>
          {index === 0 ? c.actions.back : t.previous}
        </Button>
        {last ? (
          <Button variant="primary" onClick={onDone}>
            {c.actions.done}
          </Button>
        ) : (
          <Button variant="primary" onClick={() => onIndex(index + 1)}>
            {t.next}
          </Button>
        )}
      </div>
    </div>
  );
}

function RecipeDialog({ editing, onClose }: { editing: Recipe | null; onClose: () => void }) {
  const t = useMessages(m);
  const c = useMessages(common);
  const [name, setName] = useState(editing?.name ?? "");
  const [emoji, setEmoji] = useState(editing?.emoji ?? "🥗");
  const [minutes, setMinutes] = useState(editing?.minutes?.toString() ?? "");
  const [servings, setServings] = useState(editing?.servings?.toString() ?? "");
  const [calories, setCalories] = useState(editing?.calories?.toString() ?? "");
  const [ingredients, setIngredients] = useState(
    editing?.ingredients.map((i) => (i.amount ? `${i.name} - ${i.amount}` : i.name)).join("\n") ??
      "",
  );
  const [steps, setSteps] = useState(editing?.steps.join("\n") ?? "");
  const [tags, setTags] = useState<RecipeTag[]>(editing?.tags ?? []);
  const save = useAction(
    (r, input: RecipeInput) =>
      editing
        ? r.kitchen.updateRecipe(editing.id, input)
        : r.kitchen.addRecipe(input).then(() => undefined),
    ["kitchen"],
  );
  const num = (s: string) => (s.trim() === "" ? null : Number(s));
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={editing ? t.editRecipe : t.newRecipe}
      wide
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(
            {
              name,
              emoji,
              minutes: num(minutes),
              servings: num(servings),
              calories: num(calories),
              ingredients: ingredients.split("\n").map((line) => {
                const [n, ...rest] = line.split(" - ");
                return { name: n ?? "", amount: rest.join(" - ") };
              }),
              steps: steps.split("\n"),
              tags,
            },
            { onSuccess: onClose },
          );
        }}
      >
        <div className="grid grid-cols-[1fr_80px] gap-3">
          <Field label={t.name}>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Chicken Avocado Salad"
              maxLength={80}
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
        <div className="grid grid-cols-3 gap-3">
          <Field label={t.time}>
            <Input
              type="number"
              min={0}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
            />
          </Field>
          <Field label={t.servingsLabel}>
            <Input
              type="number"
              min={1}
              value={servings}
              onChange={(e) => setServings(e.target.value)}
            />
          </Field>
          <Field label={t.calories}>
            <Input
              type="number"
              min={0}
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
            />
          </Field>
        </div>
        <p className="-mt-2 text-xs text-text-muted">{t.caloriesHint}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={t.ingredients} hint={t.ingredientsHint}>
            <Textarea
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
              rows={6}
            />
          </Field>
          <Field label={t.steps} hint={t.stepsHint}>
            <Textarea value={steps} onChange={(e) => setSteps(e.target.value)} rows={6} />
          </Field>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-text-secondary">{t.tags}</span>
          <ChipGroup
            label={t.tags}
            value={tags}
            onChange={setTags}
            options={RECIPE_TAGS.map((tag) => ({ value: tag, label: c.recipeTags[tag] }))}
          />
        </div>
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

/** Today's planned meals, for Home. */
export function mealsOn(plan: readonly PlannedMeal[], recipes: readonly Recipe[], day: string) {
  const byId = new Map(recipes.map((r) => [r.id, r]));
  return MEALS.map((meal) => {
    const entry = plan.find((p) => p.day === day && p.meal === meal);
    const recipe = entry?.recipeId ? byId.get(entry.recipeId) : undefined;
    return {
      meal,
      entry,
      recipe,
      label: recipe ? `${recipe.emoji} ${recipe.name}` : (entry?.text ?? null),
    };
  });
}

function Planner() {
  const t = useMessages(m);
  const c = useMessages(common);
  const today = useToday();
  const { data } = useKitchen();
  const [weekStart, setWeekStart] = useState(startOfWeek(today));
  const [picking, setPicking] = useState<{ day: string; meal: Meal } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const toShopping = useAction(
    (r) => r.kitchen.addPlanToShopping(weekStart, addDays(weekStart, 6)),
    ["kitchen"],
  );
  if (!data) return null;
  const days = eachDay(weekStart, addDays(weekStart, 6));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          onClick={() => setWeekStart(addDays(weekStart, -7))}
          aria-label={t.prevWeek}
        >
          ‹
        </Button>
        <span className="min-w-40 text-center text-sm font-bold">
          {t.week(
            formatShortDate(days[0] ?? weekStart, today),
            formatShortDate(days[6] ?? weekStart, today),
          )}
        </span>
        <Button
          size="sm"
          onClick={() => setWeekStart(addDays(weekStart, 7))}
          aria-label={t.nextWeek}
        >
          ›
        </Button>
        <Button
          className="ml-auto"
          onClick={() => toShopping.mutate(undefined, { onSuccess: (n) => setNote(t.added(n)) })}
        >
          <ShoppingBasket size={16} aria-hidden="true" />
          {t.addWeek}
        </Button>
      </div>
      {note ? (
        <p role="status" className="text-sm text-success">
          {note}
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {days.map((day) => (
          <section key={day} className={cn("card p-4", day === today && "neon")}>
            <h3 className="mb-2 text-sm font-bold">
              {c.weekdaysLong[new Date(`${day}T12:00`).getDay()]}{" "}
              <span className="font-normal text-text-muted">{formatShortDate(day, today)}</span>
            </h3>
            <ul className="flex flex-col gap-1.5">
              {mealsOn(data.mealPlan, data.recipes, day).map(({ meal, label }) => (
                <li key={meal}>
                  <button
                    type="button"
                    onClick={() => setPicking({ day, meal })}
                    className="chip flex w-full flex-col rounded-xl px-3 py-1.5 text-left"
                  >
                    <span className="text-[11px] font-semibold text-text-muted uppercase">
                      {c.meals[meal]}
                    </span>
                    <span className={label ? "truncate text-sm" : "text-sm text-text-muted"}>
                      {label ?? `+ ${t.plan}`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {picking ? (
        <PlanDialog
          key={`${picking.day}-${picking.meal}`}
          day={picking.day}
          meal={picking.meal}
          recipes={data.recipes}
          current={
            data.mealPlan.find((p) => p.day === picking.day && p.meal === picking.meal) ?? null
          }
          onClose={() => setPicking(null)}
        />
      ) : null}
    </div>
  );
}

function PlanDialog({
  day,
  meal,
  recipes,
  current,
  onClose,
}: {
  day: string;
  meal: Meal;
  recipes: Recipe[];
  current: PlannedMeal | null;
  onClose: () => void;
}) {
  const t = useMessages(m);
  const c = useMessages(common);
  const [recipeId, setRecipeId] = useState(current?.recipeId ?? "");
  const [text, setText] = useState(current?.text ?? "");
  const save = useAction(
    (r, x: { recipeId: string | null; text: string | null }) => r.kitchen.planMeal(day, meal, x),
    ["kitchen"],
  );
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={t.planFor(c.meals[meal], formatShortDate(day))}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(
            { recipeId: recipeId || null, text: recipeId ? null : text },
            { onSuccess: onClose },
          );
        }}
      >
        <Field label={t.choose}>
          <Select value={recipeId} onChange={(e) => setRecipeId(e.target.value)}>
            <option value="">—</option>
            {recipes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.emoji} {r.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.orText}>
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.textPlaceholder}
            disabled={recipeId !== ""}
            maxLength={80}
          />
        </Field>
        {save.error ? (
          <p role="alert" className="text-sm text-danger">
            {errorText(save.error)}
          </p>
        ) : null}
        <div className="flex justify-between gap-2">
          <Button
            variant="ghost"
            onClick={() => save.mutate({ recipeId: null, text: null }, { onSuccess: onClose })}
          >
            {t.clear}
          </Button>
          <div className="flex gap-2">
            <Button onClick={onClose}>{c.actions.cancel}</Button>
            <Button type="submit" variant="primary">
              {c.actions.save}
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

function Shopping() {
  const t = useMessages(m);
  const c = useMessages(common);
  const today = useToday();
  const { data } = useKitchen();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const add = useAction(
    (r, x: { name: string; amount: string }) => r.kitchen.addShopping(x.name, x.amount),
    ["kitchen"],
  );
  const toggle = useAction(
    (r, x: { id: string; done: boolean }) => r.kitchen.setShoppingDone(x.id, x.done),
    ["kitchen"],
  );
  const remove = useAction((r, id: string) => r.kitchen.deleteShopping(id), ["kitchen"]);
  const clear = useAction((r) => r.kitchen.clearBoughtShopping(), ["kitchen"]);
  const fromPlan = useAction(
    (r) => r.kitchen.addPlanToShopping(startOfWeek(today), addDays(startOfWeek(today), 6)),
    ["kitchen"],
  );
  if (!data) return null;
  const items = [...data.shopping].sort(
    (a, b) => Number(a.done) - Number(b.done) || a.createdAt.localeCompare(b.createdAt),
  );
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
      <section className="card p-5">
        <form
          className="mb-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add.mutate({ name, amount }, { onSuccess: () => (setName(""), setAmount("")) });
          }}
        >
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.item}
            aria-label={t.item}
            maxLength={60}
          />
          <Input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={t.amount}
            aria-label={t.amount}
            className="w-32"
          />
          <Button type="submit" variant="primary" aria-label={c.actions.add}>
            <Plus size={16} aria-hidden="true" />
          </Button>
        </form>
        {add.error ? (
          <p role="alert" className="mb-2 text-sm text-danger">
            {errorText(add.error)}
          </p>
        ) : null}
        {items.length === 0 ? (
          <EmptyState
            icon={<ShoppingBasket size={20} />}
            title={t.shoppingEmpty}
            description={t.shoppingEmptyBody}
          />
        ) : (
          <ul className="flex flex-col gap-1">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-surface"
              >
                <Checkbox
                  round
                  checked={item.done}
                  onCheckedChange={(v) => toggle.mutate({ id: item.id, done: v })}
                  label={item.name}
                />
                <span
                  className={
                    item.done ? "flex-1 text-sm text-text-muted line-through" : "flex-1 text-sm"
                  }
                >
                  {item.name}
                </span>
                <span className="text-xs text-text-muted">{item.amount}</span>
                <IconButton label={c.actions.delete} onClick={() => remove.mutate(item.id)}>
                  <Trash2 size={14} />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
      </section>
      <aside className="flex flex-col gap-2">
        <Button onClick={() => fromPlan.mutate(undefined)}>
          <ShoppingBasket size={16} aria-hidden="true" />
          {t.addWeek}
        </Button>
        {fromPlan.data !== undefined ? (
          <p role="status" className="text-sm text-success">
            {t.added(fromPlan.data)}
          </p>
        ) : null}
        <Button
          variant="ghost"
          onClick={() => clear.mutate(undefined)}
          disabled={!items.some((i) => i.done)}
        >
          {t.clearBought}
        </Button>
      </aside>
    </div>
  );
}
