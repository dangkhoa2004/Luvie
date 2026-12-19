import { Check } from "lucide-react";
import { THEMES, type ThemeId } from "@/domain/types";
import { THEME_INFO } from "@/lib/theme";
import { cn } from "@/lib/cn";
import { defineMessages } from "@/i18n/core";
import { useMessages } from "@/i18n/react";

export const themeNames = defineMessages({
  en: {
    label: "Theme",
    names: {
      "neon-pink": "Neon Pink",
      "cherry-night": "Cherry Night",
      "midnight-pink": "Midnight Pink",
      "strawberry-milk": "Strawberry Milk",
      "lavender-dream": "Lavender Dream",
      "soft-peach": "Soft Peach",
      christmas: "Christmas",
    } satisfies Record<ThemeId, string>,
  },
  vi: {
    label: "Giao diện",
    names: {
      "neon-pink": "Neon Pink",
      "cherry-night": "Cherry Night",
      "midnight-pink": "Midnight Pink",
      "strawberry-milk": "Strawberry Milk",
      "lavender-dream": "Lavender Dream",
      "soft-peach": "Soft Peach",
      christmas: "Giáng sinh",
    },
  },
});

export function ThemePicker({
  value,
  onChange,
}: {
  value: ThemeId;
  onChange: (theme: ThemeId) => void;
}) {
  const t = useMessages(themeNames);
  return (
    <div role="radiogroup" aria-label={t.label} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {THEMES.map((id) => {
        const info = THEME_INFO[id];
        const on = value === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(id)}
            className={cn(
              "flex items-center gap-2 rounded-2xl p-2 text-left text-xs font-medium transition-colors",
              on ? "chip-active" : "chip text-text-secondary hover:text-text-primary",
            )}
          >
            <span
              aria-hidden="true"
              className="relative h-8 w-8 shrink-0 rounded-xl border border-white/30"
              style={{
                background: `linear-gradient(135deg, ${info.swatch[0]} 0 45%, ${info.swatch[1]} 45% 75%, ${info.swatch[2]} 75%)`,
              }}
            >
              {on ? (
                <Check
                  size={14}
                  className="absolute inset-0 m-auto text-white drop-shadow"
                  strokeWidth={3}
                />
              ) : null}
            </span>
            <span className="truncate">{t.names[id]}</span>
          </button>
        );
      })}
    </div>
  );
}
