/** Luvie-specific building blocks on top of the primitives: progress, photos, chips, sections. */
import type { ReactNode } from "react";
import { Heart, ImageOff, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import { useMediaUrl } from "@/hooks/data";

/** A round progress ring with its content in the middle. The value is also given as text. */
export function ProgressRing({
  value,
  size = 112,
  stroke = 10,
  label,
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  label: string;
  children?: ReactNode;
}) {
  const clamped = Math.max(0, Math.min(1, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id="luvie-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--primary)" />
            <stop offset="1" stopColor="var(--secondary)" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--surface-elevated)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#luvie-ring)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped)}
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}

/**
 * A progress bar. Going over the limit is shown with a different pattern and text, not only a
 * different colour, so it is clear without relying on pink shades.
 */
export function Meter({
  value,
  label,
  over = false,
}: {
  value: number;
  label: string;
  over?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="h-2.5 w-full overflow-hidden rounded-full bg-surface-elevated"
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", over && "bg-warning")}
        style={{
          width: `${String(pct)}%`,
          background: over
            ? "repeating-linear-gradient(45deg, var(--warning), var(--warning) 6px, color-mix(in srgb, var(--warning) 70%, white) 6px, color-mix(in srgb, var(--warning) 70%, white) 12px)"
            : "linear-gradient(90deg, var(--primary), var(--secondary))",
        }}
      />
    </div>
  );
}

/** Section heading with the Luvie heart. */
export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-sm font-bold tracking-wide text-text-primary uppercase">
        <Heart size={14} className="text-primary" fill="currentColor" aria-hidden="true" />
        {children}
      </h2>
      {action}
    </div>
  );
}

/** A stored photo. Shows a soft placeholder while loading or when the file is missing. */
export function Photo({
  name,
  alt,
  className,
  fallback,
}: {
  name: string | null;
  alt: string;
  className?: string;
  fallback?: ReactNode;
}) {
  const { data: url, isLoading } = useMediaUrl(name);
  if (url)
    return <img src={url} alt={alt} draggable={false} className={cn("object-cover", className)} />;
  return (
    <div
      className={cn(
        "flex items-center justify-center bg-surface text-text-muted",
        isLoading && "skeleton",
        className,
      )}
      role="img"
      aria-label={alt}
    >
      {isLoading ? null : (fallback ?? <ImageOff size={18} aria-hidden="true" />)}
    </div>
  );
}

/** Toggle chips for picking several values (or one, with `single`). */
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  single = false,
}: {
  label: string;
  options: readonly { value: T; label: ReactNode }[];
  value: readonly T[];
  onChange: (value: T[]) => void;
  single?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => {
              if (single) onChange([o.value]);
              else onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value]);
            }}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors",
              on ? "chip-active" : "chip text-text-secondary hover:text-text-primary",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Small twinkling sparkles in a corner of a card. Decorative: hidden from screen readers. */
export function Sparkle({ className }: { className?: string }) {
  return <Sparkles size={14} aria-hidden="true" className={cn("sparkle", className)} />;
}

/** A soft tile used for stats on Home and in modules. */
export function StatTile({
  emoji,
  label,
  value,
  detail,
}: {
  emoji: string;
  label: string;
  value: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <div className="chip flex flex-col gap-1 rounded-2xl p-4">
      <span className="text-xs font-medium text-text-secondary">
        <span aria-hidden="true">{emoji} </span>
        {label}
      </span>
      <span className="text-xl font-bold text-text-primary">{value}</span>
      {detail ? <span className="text-xs text-text-muted">{detail}</span> : null}
    </div>
  );
}

/** A page body with consistent padding and scrolling. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("h-full overflow-y-auto px-6 py-6 md:px-8", className)}>
      <div className="mx-auto flex max-w-6xl flex-col gap-6">{children}</div>
    </div>
  );
}

/** Explains honestly that a feature is not available yet, without pretending it works. */
export function Unavailable({
  icon,
  title,
  body,
}: {
  icon: ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="chip flex items-start gap-3 rounded-2xl border-dashed p-4">
      <div className="mt-0.5 text-primary">{icon}</div>
      <div>
        <p className="text-sm font-semibold text-text-primary">{title}</p>
        <p className="mt-0.5 text-sm text-text-secondary">{body}</p>
      </div>
    </div>
  );
}
