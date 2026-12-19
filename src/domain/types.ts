import type { LanguagePreference } from "@/i18n/core";

/** Personal themes. Each has its own palette; three are dark, three are light. */
export const THEMES = [
  "neon-pink",
  "cherry-night",
  "midnight-pink",
  "strawberry-milk",
  "lavender-dream",
  "soft-peach",
  "christmas",
] as const;
export type ThemeId = (typeof THEMES)[number];

export const CURRENCIES = ["VND", "USD", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export interface AppSettings {
  language: LanguagePreference;
  theme: ThemeId;
  currency: Currency;
  /** Sparkles and glow decorations. Information stays readable either way. */
  decorations: boolean;
  /** Notification categories the user controls separately. */
  notifyWellness: boolean;
  notifyBudget: boolean;
  /** Keep running in the tray when the window closes, so reminders still arrive. */
  closeToTray: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  language: "system",
  theme: "neon-pink",
  currency: "VND",
  decorations: true,
  notifyWellness: true,
  notifyBudget: true,
  closeToTray: true,
};

export interface UserProfile {
  nickname: string;
  /** Media file name of the profile picture. */
  avatar: string | null;
  createdAt: string;
}
