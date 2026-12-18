import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { toLocalDateString } from "@/domain/calendar-date";
import type { MoneyCategory } from "@/domain/money";
import { cn } from "@/lib/cn";
import { common } from "@/i18n/common";
import { messagesFor } from "@/i18n/core";

/** The current time, refreshed every `everyMs` (so Home rolls over at midnight). */
export function useNow(everyMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}

export function useToday(): string {
  return toLocalDateString(useNow());
}

/** Display name of a money category: built-in ones are translated. */
export function categoryName(category: MoneyCategory | undefined): string {
  if (!category) return messagesFor(common).categories.other;
  return category.key ? messagesFor(common).categories[category.key] : category.name;
}

/** The active tab of a module page, kept in the URL (?tab=…) so it can be linked to. */
export function useTab<T extends string>(tabs: readonly T[], fallback: T): [T, (tab: T) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get("tab");
  const tab = (tabs as readonly string[]).includes(raw ?? "") ? (raw as T) : fallback;
  const setTab = (next: T) => {
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        p.set("tab", next);
        return p;
      },
      { replace: true },
    );
  };
  return [tab, setTab];
}

/** Module tabs: a row of pill buttons. */
export function Tabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string;
  tabs: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (tab: T) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="chip flex w-fit max-w-full gap-1 overflow-x-auto rounded-full p-1"
    >
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={value === tab.value}
          onClick={() => onChange(tab.value)}
          className={cn(
            "shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
            value === tab.value
              ? "bg-primary text-on-primary shadow-[0_4px_14px_-6px_var(--glow)]"
              : "text-text-secondary hover:text-text-primary",
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

/** Page title with a cute subtitle. */
export function ModuleHeader({
  emoji,
  title,
  subtitle,
  actions,
}: {
  emoji: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-text-primary">
          <span aria-hidden="true">{emoji}</span>
          {title}
        </h1>
        <p className="mt-1 text-sm text-text-secondary">{subtitle}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

/** Parses a number typed by the user; empty or invalid gives NaN. Accepts "120.000" and "120,5". */
export function parseAmount(text: string): number {
  const cleaned = text.replace(/\s/g, "");
  if (!cleaned) return Number.NaN;
  // "120.000" (vi grouping) → 120000; "12.50" with two decimals → 12.5.
  if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) return Number(cleaned.replace(/\./g, ""));
  return Number(cleaned.replace(/,(\d{1,2})$/, ".$1").replace(/,/g, ""));
}
