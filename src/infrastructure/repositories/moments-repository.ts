import { toLocalDateString } from "@/domain/calendar-date";
import { newId, NotFoundError, ValidationError } from "@/domain/errors";
import type { Moment } from "@/domain/moments";
import type { DataStore } from "../storage/data-store";

export class MomentsRepository {
  constructor(
    private readonly store: DataStore,
    private readonly now: () => Date,
  ) {}

  list(): Promise<Moment[]> {
    return Promise.resolve(
      this.store.read((doc) =>
        structuredClone(doc.moments).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      ),
    );
  }

  /** Saves a moment privately on this computer. Sharing is not available yet. */
  async add(input: {
    photo: string;
    caption: string;
    mood: string | null;
    outfitId: string | null;
  }): Promise<string> {
    if (!input.photo) throw new ValidationError("Add a photo first.");
    const caption = input.caption.trim();
    if (caption.length > 280) throw new ValidationError("Keep it under 280 characters.");
    return this.store.mutate((doc) => {
      const now = this.now();
      const moment: Moment = {
        id: newId(),
        photo: input.photo,
        caption,
        mood: input.mood,
        day: toLocalDateString(now),
        outfitId:
          input.outfitId && doc.closet.outfits.some((o) => o.id === input.outfitId)
            ? input.outfitId
            : null,
        audience: "private",
        createdAt: now.toISOString(),
      };
      doc.moments.push(moment);
      return moment.id;
    });
  }

  async updateCaption(id: string, caption: string): Promise<void> {
    const text = caption.trim();
    if (text.length > 280) throw new ValidationError("Keep it under 280 characters.");
    await this.store.mutate((doc) => {
      const moment = doc.moments.find((m) => m.id === id);
      if (!moment) throw new NotFoundError("That item no longer exists.");
      moment.caption = text;
    });
  }

  /** Deletes a moment and returns its photo so the file can be removed. */
  async delete(id: string): Promise<string | null> {
    return this.store.mutate((doc) => {
      const moment = doc.moments.find((m) => m.id === id);
      doc.moments = doc.moments.filter((m) => m.id !== id);
      return moment?.photo ?? null;
    });
  }
}
