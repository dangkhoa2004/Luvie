import type { ThemeId } from "@/domain/types";

export interface ThemeInfo {
  id: ThemeId;
  mode: "dark" | "light";
  /** Swatch colours for the theme picker: background, accent, highlight. */
  swatch: readonly [string, string, string];
}

/** The palettes themselves live in styles/globals.css under [data-theme="…"]. */
export const THEME_INFO: Readonly<Record<ThemeId, ThemeInfo>> = {
  "neon-pink": { id: "neon-pink", mode: "dark", swatch: ["#120814", "#ff3ea5", "#b26bff"] },
  "cherry-night": { id: "cherry-night", mode: "dark", swatch: ["#150709", "#ff4d6d", "#ff9eb5"] },
  "midnight-pink": { id: "midnight-pink", mode: "dark", swatch: ["#0b0b1d", "#ff7ac8", "#7d8bff"] },
  "strawberry-milk": {
    id: "strawberry-milk",
    mode: "light",
    swatch: ["#fff5f9", "#e83e8c", "#ff9ccb"],
  },
  "lavender-dream": {
    id: "lavender-dream",
    mode: "light",
    swatch: ["#f7f3ff", "#8b5cf6", "#f08cc8"],
  },
  "soft-peach": { id: "soft-peach", mode: "light", swatch: ["#fff7f2", "#e8590c", "#ff9eb0"] },
  christmas: { id: "christmas", mode: "dark", swatch: ["#1b0709", "#e53940", "#3ddc84"] },
};

/** Applies a theme and the decorations preference to the document root. Safe to call repeatedly. */
export function applyTheme(
  theme: ThemeId,
  decorations: boolean,
  root: HTMLElement = document.documentElement,
): void {
  const info = THEME_INFO[theme];
  root.dataset["theme"] = theme;
  root.dataset["mode"] = info.mode;
  root.dataset["decor"] = decorations ? "on" : "off";
  root.style.colorScheme = info.mode;
}
