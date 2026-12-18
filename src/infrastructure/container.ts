import { toLocalDateString } from "@/domain/calendar-date";
import { DataStore, type DataFile } from "./storage/data-store";
import { referencedMedia } from "./storage/document";
import { ClosetRepository } from "./repositories/closet-repository";
import { KitchenRepository } from "./repositories/kitchen-repository";
import { MomentsRepository } from "./repositories/moments-repository";
import { MoneyRepository } from "./repositories/money-repository";
import { ProfileRepository, SettingsRepository } from "./repositories/settings-repository";
import { WellnessRepository } from "./repositories/wellness-repository";
import { isTauriHost, TauriDataFile } from "./tauri/platform";
import { createMediaStore, type MediaStore } from "./tauri/media";
import {
  noSocialProvider,
  noTryOnProvider,
  type SocialProvider,
  type TryOnProvider,
} from "./social/social-provider";

export interface Repositories {
  settings: SettingsRepository;
  profile: ProfileRepository;
  money: MoneyRepository;
  wellness: WellnessRepository;
  kitchen: KitchenRepository;
  closet: ClosetRepository;
  moments: MomentsRepository;
  media: MediaStore;
  social: SocialProvider;
  tryOn: TryOnProvider;
}

/** Builds every repository over one data store. Used by the app and by tests. */
export function createRepositories(
  store: DataStore,
  media: MediaStore,
  now: () => Date = () => new Date(),
): Repositories {
  return {
    settings: new SettingsRepository(store),
    profile: new ProfileRepository(store, now),
    money: new MoneyRepository(store, now),
    wellness: new WellnessRepository(store, now),
    kitchen: new KitchenRepository(store, now),
    closet: new ClosetRepository(store, now),
    moments: new MomentsRepository(store, now),
    media,
    social: noSocialProvider,
    tryOn: noTryOnProvider,
  };
}

export interface BootResult {
  repos: Repositories;
  /** Set when the data file was unreadable and the previous save was restored instead. */
  recoveredFrom: string | null;
}

/** Opens the JSON data file (creating it on first run) and prepares the repositories. */
export async function bootStorage(file: DataFile | null = null): Promise<BootResult> {
  let source = file;
  if (source === null) {
    if (!isTauriHost()) {
      throw new Error("Luvie must run inside the desktop app. Open it with `pnpm tauri dev`.");
    }
    source = new TauriDataFile();
  }
  const { store, recoveredFrom } = await DataStore.open(source);
  const media = createMediaStore();
  const repos = createRepositories(store, media);
  await repos.money.applyRecurring(toLocalDateString(new Date()));
  // Remove photos that nothing refers to any more. Skipped after a recovery, when the restored
  // (older) data may not list photos that the lost newer data still used.
  if (file === null && recoveredFrom === null) {
    void media.prune(store.read(referencedMedia)).catch(() => undefined);
  }
  return { repos, recoveredFrom };
}
