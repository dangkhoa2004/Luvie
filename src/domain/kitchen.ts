/**
 * Kitchen: the user's own recipes, a meal planner and a shopping list. Calories are whatever the
 * user entered and are always labelled as an estimate; Luvie never invents nutrition values.
 */
export const RECIPE_TAGS = [
  "healthy",
  "highProtein",
  "lowCalorie",
  "vegetarian",
  "quick",
  "breakfast",
  "lunch",
  "dinner",
  "snack",
] as const;
export type RecipeTag = (typeof RECIPE_TAGS)[number];

export const MEALS = ["breakfast", "lunch", "dinner", "snack"] as const;
export type Meal = (typeof MEALS)[number];

export interface Ingredient {
  name: string;
  amount: string;
}

export interface Recipe {
  id: string;
  name: string;
  emoji: string;
  minutes: number | null;
  servings: number | null;
  /** Estimated by the user. Null when unknown. */
  calories: number | null;
  ingredients: Ingredient[];
  steps: string[];
  tags: RecipeTag[];
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
}

/** One planned meal: a saved recipe or a short free-text note ("Greek yogurt + strawberry"). */
export interface PlannedMeal {
  id: string;
  day: string;
  meal: Meal;
  recipeId: string | null;
  text: string | null;
}

export interface ShoppingItem {
  id: string;
  name: string;
  amount: string;
  done: boolean;
  /** Recipe the item came from, when generated from the meal plan. */
  recipeId: string | null;
  createdAt: string;
}

/** "Quick" means a recipe that takes at most this many minutes. */
export const QUICK_MINUTES = 20;

export function isQuick(recipe: Recipe): boolean {
  return (
    recipe.tags.includes("quick") || (recipe.minutes !== null && recipe.minutes <= QUICK_MINUTES)
  );
}

/**
 * Ingredients needed for the planned meals between two dates, merged by name (case-insensitive).
 * Amounts are free text, so they are listed side by side instead of added up.
 */
export function ingredientsForPlan(
  plan: readonly PlannedMeal[],
  recipes: readonly Recipe[],
  from: string,
  to: string,
): { name: string; amounts: string[]; recipeIds: string[] }[] {
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const merged = new Map<string, { name: string; amounts: string[]; recipeIds: string[] }>();
  for (const entry of plan) {
    if (entry.day < from || entry.day > to || !entry.recipeId) continue;
    const recipe = byId.get(entry.recipeId);
    if (!recipe) continue;
    for (const ing of recipe.ingredients) {
      const key = ing.name.trim().toLowerCase();
      if (!key) continue;
      const row = merged.get(key) ?? { name: ing.name.trim(), amounts: [], recipeIds: [] };
      if (ing.amount.trim()) row.amounts.push(ing.amount.trim());
      if (!row.recipeIds.includes(recipe.id)) row.recipeIds.push(recipe.id);
      merged.set(key, row);
    }
  }
  return [...merged.values()].sort((a, b) => a.name.localeCompare(b.name));
}
