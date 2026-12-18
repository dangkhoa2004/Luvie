import { isDateOnly, toLocalDateString } from "@/domain/calendar-date";
import { newId, NotFoundError, requireText, ValidationError } from "@/domain/errors";
import type {
  Occasion,
  Outfit,
  OutfitPlan,
  Season,
  WardrobeCategory,
  WardrobeItem,
} from "@/domain/closet";
import type { DataStore } from "../storage/data-store";
import { makeTransaction } from "./money-repository";

export interface ClosetSnapshot {
  items: WardrobeItem[];
  outfits: Outfit[];
  plan: OutfitPlan[];
}

export interface ItemInput {
  name: string;
  category: WardrobeCategory;
  color: string;
  brand: string;
  seasons: Season[];
  tags: string[];
  photo: string | null;
  price: number | null;
}

function cleanItem(input: ItemInput) {
  if (input.price !== null && (!Number.isFinite(input.price) || input.price < 0)) {
    throw new ValidationError("Enter an amount above 0.");
  }
  return {
    name: requireText(input.name, "Give it a name.", 60),
    category: input.category,
    color: input.color.trim().slice(0, 30),
    brand: input.brand.trim().slice(0, 40),
    seasons: [...new Set(input.seasons)],
    tags: [...new Set(input.tags.map((t) => t.trim()).filter(Boolean))].slice(0, 10),
    photo: input.photo,
    price: input.price,
  };
}

/** The built-in category that a wardrobe purchase is recorded under. */
const FASHION_CATEGORY = "cat-fashion";

export class ClosetRepository {
  constructor(
    private readonly store: DataStore,
    private readonly now: () => Date,
  ) {}

  snapshot(): Promise<ClosetSnapshot> {
    return Promise.resolve(this.store.read((doc) => structuredClone(doc.closet)));
  }

  /**
   * Adds a wardrobe piece. With `addToSpending`, its price is also recorded as a Fashion expense
   * dated today, in the same save, so the two can never disagree.
   */
  async addItem(input: ItemInput, addToSpending: boolean): Promise<string> {
    const clean = cleanItem(input);
    return this.store.mutate((doc) => {
      const now = this.now();
      const item: WardrobeItem = {
        ...clean,
        id: newId(),
        favorite: false,
        createdAt: now.toISOString(),
      };
      doc.closet.items.push(item);
      if (addToSpending && clean.price !== null && clean.price > 0) {
        doc.money.transactions.push(
          makeTransaction(
            doc,
            {
              type: "expense",
              amount: clean.price,
              categoryId: FASHION_CATEGORY,
              note: clean.name,
              date: toLocalDateString(now),
            },
            now,
            { kind: "closet", id: item.id },
          ),
        );
      }
      return item.id;
    });
  }

  /** Updates a piece. Returns the old photo when it was replaced, so the caller can delete it. */
  async updateItem(id: string, input: ItemInput): Promise<string | null> {
    const clean = cleanItem(input);
    return this.store.mutate((doc) => {
      const item = doc.closet.items.find((i) => i.id === id);
      if (!item) throw new NotFoundError("That item no longer exists.");
      const oldPhoto = item.photo !== clean.photo ? item.photo : null;
      Object.assign(item, clean);
      return oldPhoto;
    });
  }

  async setItemFavorite(id: string, favorite: boolean): Promise<void> {
    await this.store.mutate((doc) => {
      const item = doc.closet.items.find((i) => i.id === id);
      if (item) item.favorite = favorite;
    });
  }

  /** Deletes a piece and takes it out of outfits. Returns its photo so it can be removed. */
  async deleteItem(id: string): Promise<string | null> {
    return this.store.mutate((doc) => {
      const item = doc.closet.items.find((i) => i.id === id);
      doc.closet.items = doc.closet.items.filter((i) => i.id !== id);
      for (const outfit of doc.closet.outfits)
        outfit.itemIds = outfit.itemIds.filter((x) => x !== id);
      return item?.photo ?? null;
    });
  }

  async saveOutfit(
    id: string | null,
    input: { name: string; itemIds: string[]; occasion: Occasion },
  ): Promise<string> {
    const name = requireText(input.name, "Give it a name.", 60);
    if (input.itemIds.length === 0)
      throw new ValidationError("Add at least one piece to the outfit.");
    return this.store.mutate((doc) => {
      const itemIds = [...new Set(input.itemIds)].filter((x) =>
        doc.closet.items.some((i) => i.id === x),
      );
      if (itemIds.length === 0) throw new ValidationError("Add at least one piece to the outfit.");
      if (id) {
        const outfit = doc.closet.outfits.find((o) => o.id === id);
        if (!outfit) throw new NotFoundError("That item no longer exists.");
        Object.assign(outfit, { name, itemIds, occasion: input.occasion });
        return id;
      }
      const outfit: Outfit = {
        id: newId(),
        name,
        itemIds,
        occasion: input.occasion,
        favorite: false,
        createdAt: this.now().toISOString(),
      };
      doc.closet.outfits.push(outfit);
      return outfit.id;
    });
  }

  async setOutfitFavorite(id: string, favorite: boolean): Promise<void> {
    await this.store.mutate((doc) => {
      const outfit = doc.closet.outfits.find((o) => o.id === id);
      if (outfit) outfit.favorite = favorite;
    });
  }

  async deleteOutfit(id: string): Promise<void> {
    await this.store.mutate((doc) => {
      doc.closet.outfits = doc.closet.outfits.filter((o) => o.id !== id);
      doc.closet.plan = doc.closet.plan.filter((p) => p.outfitId !== id);
      for (const m of doc.moments) if (m.outfitId === id) m.outfitId = null;
    });
  }

  /** Plans an outfit for a date (one per day). Null clears the day. */
  async planOutfit(day: string, outfitId: string | null): Promise<void> {
    if (!isDateOnly(day)) throw new ValidationError("Pick a date.");
    await this.store.mutate((doc) => {
      doc.closet.plan = doc.closet.plan.filter((p) => p.day !== day);
      if (outfitId) {
        if (!doc.closet.outfits.some((o) => o.id === outfitId)) {
          throw new NotFoundError("That item no longer exists.");
        }
        doc.closet.plan.push({ day, outfitId });
      }
    });
  }
}
