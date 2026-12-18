import { DEFAULT_SETTINGS, type AppSettings, type UserProfile } from "@/domain/types";
import { requireText } from "@/domain/errors";
import type { DataStore } from "../storage/data-store";

/**
 * Settings live in the data file's `settings` object, one entry per setting name. Unknown names
 * are ignored and missing ones fall back to the defaults, so an older or hand-edited file never
 * breaks startup.
 */
export class SettingsRepository {
  constructor(private readonly store: DataStore) {}

  load(): Promise<AppSettings> {
    return Promise.resolve(
      this.store.read((doc) => {
        const merged: Record<string, unknown> = { ...DEFAULT_SETTINGS };
        for (const [name, value] of Object.entries(doc.settings)) {
          if (name in DEFAULT_SETTINGS && value !== undefined) merged[name] = value;
        }
        return merged as unknown as AppSettings;
      }),
    );
  }

  async save(patch: Partial<AppSettings>): Promise<void> {
    if (Object.keys(patch).length === 0) return;
    await this.store.mutate((doc) => {
      Object.assign(doc.settings, patch);
    });
  }

  /** Internal state such as "budget alert already sent this month". */
  getState(key: string): string | null {
    return this.store.read((doc) => doc.state[key] ?? null);
  }

  async setState(key: string, value: string): Promise<void> {
    await this.store.mutate((doc) => {
      doc.state[key] = value;
    });
  }
}

export class ProfileRepository {
  constructor(
    private readonly store: DataStore,
    private readonly now: () => Date,
  ) {}

  get(): Promise<UserProfile | null> {
    return Promise.resolve(this.store.read((doc) => (doc.profile ? { ...doc.profile } : null)));
  }

  /** Creates or updates the profile. Returns the previous avatar when it was replaced. */
  async save(input: { nickname: string; avatar: string | null }): Promise<string | null> {
    const nickname = requireText(input.nickname, "Enter your nickname.", 40);
    return this.store.mutate((doc) => {
      const previous = doc.profile?.avatar ?? null;
      doc.profile = {
        nickname,
        avatar: input.avatar,
        createdAt: doc.profile?.createdAt ?? this.now().toISOString(),
      };
      return previous !== input.avatar ? previous : null;
    });
  }
}
