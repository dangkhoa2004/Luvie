/** Closet: a digital wardrobe, outfits built from it and an outfit calendar. */
export const WARDROBE_CATEGORIES = [
  "tops",
  "bottoms",
  "dresses",
  "outerwear",
  "shoes",
  "bags",
  "accessories",
  "jewelry",
] as const;
export type WardrobeCategory = (typeof WARDROBE_CATEGORIES)[number];

export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export type Season = (typeof SEASONS)[number];

export const OCCASIONS = [
  "everyday",
  "school",
  "work",
  "date",
  "party",
  "sport",
  "travel",
] as const;
export type Occasion = (typeof OCCASIONS)[number];

export interface WardrobeItem {
  id: string;
  name: string;
  category: WardrobeCategory;
  color: string;
  brand: string;
  seasons: Season[];
  tags: string[];
  /** Media file name of the photo. */
  photo: string | null;
  favorite: boolean;
  /** Price paid, if the user wants to remember it. */
  price: number | null;
  createdAt: string;
}

export interface Outfit {
  id: string;
  name: string;
  itemIds: string[];
  occasion: Occasion;
  favorite: boolean;
  createdAt: string;
}

export interface OutfitPlan {
  day: string;
  outfitId: string;
}

/** Order in which pieces are stacked in the outfit preview: head to toe, then extras. */
export const OUTFIT_ORDER: readonly WardrobeCategory[] = [
  "outerwear",
  "tops",
  "dresses",
  "bottoms",
  "shoes",
  "bags",
  "accessories",
  "jewelry",
];

export function outfitPieces(outfit: Outfit, items: readonly WardrobeItem[]): WardrobeItem[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  return outfit.itemIds
    .map((id) => byId.get(id))
    .filter((i): i is WardrobeItem => i !== undefined)
    .sort((a, b) => OUTFIT_ORDER.indexOf(a.category) - OUTFIT_ORDER.indexOf(b.category));
}

/** Last planned date of each outfit up to `today`, for "reuse a previous outfit". */
export function lastWorn(plan: readonly OutfitPlan[], today: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const p of plan) {
    if (p.day > today) continue;
    const prev = out.get(p.outfitId);
    if (!prev || p.day > prev) out.set(p.outfitId, p.day);
  }
  return out;
}
