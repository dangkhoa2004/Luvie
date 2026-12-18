import { describe, expect, it } from "vitest";
import { DataStore, MemoryDataFile } from "../storage/data-store";
import { parseDocument } from "../storage/document";
import { MemoryMediaStore } from "../tauri/media";
import { createRepositories } from "../container";

async function setup(now = new Date(2026, 11, 18, 9, 0)) {
  const file = new MemoryDataFile();
  const { store } = await DataStore.open(file, () => now);
  return { file, store, repos: createRepositories(store, new MemoryMediaStore(), () => now) };
}

describe("data store", () => {
  it("creates a valid Luvie file on first run", async () => {
    const { file } = await setup();
    expect(file.main).not.toBeNull();
    const doc = parseDocument(file.main ?? "");
    expect(doc.format).toBe("luvie");
    expect(doc.money.categories.some((c) => c.key === "fashion")).toBe(true);
  });

  it("keeps memory unchanged when a save fails", async () => {
    const { file, repos } = await setup();
    file.failWrites = true;
    await expect(
      repos.money.addGoal({ name: "Bag", emoji: "👜", target: 100, deadline: null }),
    ).rejects.toThrow(/Could not save/);
    file.failWrites = false;
    expect((await repos.money.snapshot()).goals).toEqual([]);
  });

  it("recovers from a damaged file using the backup", async () => {
    const { file } = await setup();
    const good = file.main;
    file.backup = good;
    file.main = "{ broken";
    const { store, recoveredFrom } = await DataStore.open(file);
    expect(recoveredFrom).not.toBeNull();
    expect(store.read((d) => d.format)).toBe("luvie");
  });
});

describe("repositories", () => {
  it("validates money input", async () => {
    const { repos } = await setup();
    await expect(
      repos.money.addTransaction({
        type: "expense",
        amount: 0,
        categoryId: "cat-food",
        note: "",
        date: "2026-12-18",
      }),
    ).rejects.toThrow("Enter an amount above 0.");
    await expect(
      repos.money.addTransaction({
        type: "expense",
        amount: 10,
        categoryId: "cat-salary",
        note: "",
        date: "2026-12-18",
      }),
    ).rejects.toThrow("Pick a category.");
  });

  it("records a wardrobe purchase as a fashion expense in the same save", async () => {
    const { repos } = await setup();
    const id = await repos.closet.addItem(
      {
        name: "Pink cardigan",
        category: "tops",
        color: "pink",
        brand: "",
        seasons: [],
        tags: [],
        photo: null,
        price: 350000,
      },
      true,
    );
    const money = await repos.money.snapshot();
    expect(money.transactions).toHaveLength(1);
    expect(money.transactions[0]).toMatchObject({
      amount: 350000,
      categoryId: "cat-fashion",
      source: { kind: "closet", id },
    });
  });

  it("applies recurring entries once", async () => {
    const { repos } = await setup();
    await repos.money.addRecurring({
      title: "Spotify",
      type: "expense",
      amount: 59000,
      categoryId: "cat-subscriptions",
      frequency: "monthly",
      day: 10,
      startDate: "2026-11-01",
    });
    expect(await repos.money.applyRecurring("2026-12-18")).toBe(2);
    expect(await repos.money.applyRecurring("2026-12-18")).toBe(0);
  });

  it("removes deleted wardrobe pieces from outfits and keeps planned meal names", async () => {
    const { repos } = await setup();
    const item = await repos.closet.addItem(
      {
        name: "Skirt",
        category: "bottoms",
        color: "",
        brand: "",
        seasons: [],
        tags: [],
        photo: null,
        price: null,
      },
      false,
    );
    const other = await repos.closet.addItem(
      {
        name: "Shoes",
        category: "shoes",
        color: "",
        brand: "",
        seasons: [],
        tags: [],
        photo: null,
        price: null,
      },
      false,
    );
    const outfit = await repos.closet.saveOutfit(null, {
      name: "Cute",
      itemIds: [item, other],
      occasion: "date",
    });
    await repos.closet.deleteItem(item);
    expect((await repos.closet.snapshot()).outfits.find((o) => o.id === outfit)?.itemIds).toEqual([
      other,
    ]);

    const recipe = await repos.kitchen.addRecipe({
      name: "Salad",
      emoji: "🥗",
      minutes: 10,
      servings: 1,
      calories: null,
      ingredients: [{ name: "Lettuce", amount: "1" }],
      steps: ["Mix"],
      tags: [],
    });
    await repos.kitchen.planMeal("2026-12-18", "lunch", { recipeId: recipe, text: null });
    expect(await repos.kitchen.addPlanToShopping("2026-12-14", "2026-12-20")).toBe(1);
    await repos.kitchen.deleteRecipe(recipe);
    expect((await repos.kitchen.snapshot()).mealPlan[0]).toMatchObject({
      recipeId: null,
      text: "Salad",
    });
  });

  it("rejects invalid reminder schedules", async () => {
    const { repos } = await setup();
    await expect(
      repos.wellness.addReminder({
        title: "Gym",
        kind: "exercise",
        schedule: { kind: "weekdays", days: [], time: "17:30" },
      }),
    ).rejects.toThrow("Pick at least one weekday.");
    await expect(
      repos.wellness.addReminder({
        title: "Water",
        kind: "water",
        schedule: { kind: "interval", everyMinutes: 60, from: "20:00", to: "08:00" },
      }),
    ).rejects.toThrow("The end time must be after the start time.");
  });
});
