import { isDateOnly } from "@/domain/calendar-date";
import { newId, NotFoundError, requireText, ValidationError } from "@/domain/errors";
import {
  ingredientsForPlan,
  type Ingredient,
  type Meal,
  type PlannedMeal,
  type Recipe,
  type RecipeTag,
  type ShoppingItem,
} from "@/domain/kitchen";
import type { DataStore } from "../storage/data-store";

export interface KitchenSnapshot {
  recipes: Recipe[];
  mealPlan: PlannedMeal[];
  shopping: ShoppingItem[];
}

export interface RecipeInput {
  name: string;
  emoji: string;
  minutes: number | null;
  servings: number | null;
  calories: number | null;
  ingredients: Ingredient[];
  steps: string[];
  tags: RecipeTag[];
}

function optionalCount(value: number | null, max: number): number | null {
  if (value === null || Number.isNaN(value)) return null;
  if (!Number.isFinite(value) || value < 0 || value > max)
    throw new ValidationError("That amount is too large.");
  return Math.round(value);
}

function cleanRecipe(input: RecipeInput) {
  return {
    name: requireText(input.name, "Give it a name.", 80),
    emoji: input.emoji || "🥗",
    minutes: optionalCount(input.minutes, 24 * 60),
    servings: input.servings === null ? null : Math.max(1, optionalCount(input.servings, 100) ?? 1),
    calories: optionalCount(input.calories, 10000),
    ingredients: input.ingredients
      .map((i) => ({ name: i.name.trim(), amount: i.amount.trim() }))
      .filter((i) => i.name.length > 0),
    steps: input.steps.map((s) => s.trim()).filter((s) => s.length > 0),
    tags: [...new Set(input.tags)],
  };
}

export class KitchenRepository {
  constructor(
    private readonly store: DataStore,
    private readonly now: () => Date,
  ) {}

  snapshot(): Promise<KitchenSnapshot> {
    return Promise.resolve(this.store.read((doc) => structuredClone(doc.kitchen)));
  }

  async addRecipe(input: RecipeInput): Promise<string> {
    const clean = cleanRecipe(input);
    return this.store.mutate((doc) => {
      const at = this.now().toISOString();
      const recipe: Recipe = {
        ...clean,
        id: newId(),
        favorite: false,
        createdAt: at,
        updatedAt: at,
      };
      doc.kitchen.recipes.push(recipe);
      return recipe.id;
    });
  }

  async updateRecipe(id: string, input: RecipeInput): Promise<void> {
    const clean = cleanRecipe(input);
    await this.store.mutate((doc) => {
      const recipe = doc.kitchen.recipes.find((r) => r.id === id);
      if (!recipe) throw new NotFoundError("That item no longer exists.");
      Object.assign(recipe, clean, { updatedAt: this.now().toISOString() });
    });
  }

  async setFavorite(id: string, favorite: boolean): Promise<void> {
    await this.store.mutate((doc) => {
      const recipe = doc.kitchen.recipes.find((r) => r.id === id);
      if (!recipe) throw new NotFoundError("That item no longer exists.");
      recipe.favorite = favorite;
    });
  }

  /** Deletes a recipe. Planned meals that used it keep its name as text. */
  async deleteRecipe(id: string): Promise<void> {
    await this.store.mutate((doc) => {
      const recipe = doc.kitchen.recipes.find((r) => r.id === id);
      if (!recipe) return;
      for (const meal of doc.kitchen.mealPlan) {
        if (meal.recipeId === id) {
          meal.recipeId = null;
          meal.text = recipe.name;
        }
      }
      doc.kitchen.recipes = doc.kitchen.recipes.filter((r) => r.id !== id);
    });
  }

  /** Sets what is planned for one meal of a day (replacing it). Both null clears it. */
  async planMeal(
    day: string,
    meal: Meal,
    choice: { recipeId: string | null; text: string | null },
  ): Promise<void> {
    if (!isDateOnly(day)) throw new ValidationError("Pick a date.");
    const text = choice.text?.trim() || null;
    if (text && text.length > 80) throw new ValidationError("Keep it under 80 characters.");
    await this.store.mutate((doc) => {
      doc.kitchen.mealPlan = doc.kitchen.mealPlan.filter(
        (m) => !(m.day === day && m.meal === meal),
      );
      if (choice.recipeId && !doc.kitchen.recipes.some((r) => r.id === choice.recipeId)) {
        throw new NotFoundError("That item no longer exists.");
      }
      if (choice.recipeId || text) {
        doc.kitchen.mealPlan.push({
          id: newId(),
          day,
          meal,
          recipeId: choice.recipeId,
          text: choice.recipeId ? null : text,
        });
      }
    });
  }

  async addShopping(name: string, amount: string): Promise<void> {
    const clean = requireText(name, "Give it a name.", 60);
    await this.store.mutate((doc) => {
      doc.kitchen.shopping.push({
        id: newId(),
        name: clean,
        amount: amount.trim(),
        done: false,
        recipeId: null,
        createdAt: this.now().toISOString(),
      });
    });
  }

  /**
   * Adds the ingredients of the meals planned between two dates to the shopping list, skipping
   * names already on the list and not yet bought. Returns how many were added.
   */
  async addPlanToShopping(from: string, to: string): Promise<number> {
    return this.store.mutate((doc) => {
      const open = new Set(
        doc.kitchen.shopping.filter((s) => !s.done).map((s) => s.name.toLowerCase()),
      );
      let added = 0;
      for (const row of ingredientsForPlan(doc.kitchen.mealPlan, doc.kitchen.recipes, from, to)) {
        if (open.has(row.name.toLowerCase())) continue;
        doc.kitchen.shopping.push({
          id: newId(),
          name: row.name,
          amount: row.amounts.join(" + "),
          done: false,
          recipeId: row.recipeIds[0] ?? null,
          createdAt: this.now().toISOString(),
        });
        added++;
      }
      return added;
    });
  }

  async setShoppingDone(id: string, done: boolean): Promise<void> {
    await this.store.mutate((doc) => {
      const item = doc.kitchen.shopping.find((s) => s.id === id);
      if (item) item.done = done;
    });
  }

  async deleteShopping(id: string): Promise<void> {
    await this.store.mutate((doc) => {
      doc.kitchen.shopping = doc.kitchen.shopping.filter((s) => s.id !== id);
    });
  }

  async clearBoughtShopping(): Promise<void> {
    await this.store.mutate((doc) => {
      doc.kitchen.shopping = doc.kitchen.shopping.filter((s) => !s.done);
    });
  }
}
