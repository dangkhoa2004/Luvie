import type { Currency } from "@/domain/types";
import { addDays, toLocalDateString } from "@/domain/calendar-date";
import { activeLanguage, localeTag, messagesFor } from "@/i18n/core";
import { common } from "@/i18n/common";

const moneyFormats = new Map<string, Intl.NumberFormat>();

/** "120.000 ₫" / "$12.50". VND has no decimals. */
export function formatMoney(amount: number, currency: Currency): string {
  const locale = localeTag();
  const key = `${locale}|${currency}`;
  let format = moneyFormats.get(key);
  if (!format) {
    format = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "VND" ? 0 : 2,
    });
    moneyFormats.set(key, format);
  }
  return format.format(amount);
}

/** Plain grouped number, e.g. "1.250". */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat(localeTag(), { maximumFractionDigits: 0 }).format(value);
}

function dateOf(date: string): Date {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
}

/** "Thursday, December 18" / "Thứ Năm, 18 tháng 12". */
export function formatLongDate(date: string): string {
  return new Intl.DateTimeFormat(localeTag(), {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(dateOf(date));
}

/** "18 Dec" style short date, with "Today"/"Yesterday"/"Tomorrow" for nearby days. */
export function formatShortDate(
  date: string,
  today: string = toLocalDateString(new Date()),
): string {
  const t = messagesFor(common).days;
  if (date === today) return t.today;
  if (date === addDays(today, -1)) return t.yesterday;
  if (date === addDays(today, 1)) return t.tomorrow;
  return new Intl.DateTimeFormat(localeTag(), { day: "numeric", month: "short" }).format(
    dateOf(date),
  );
}

/** "December 2026". */
export function formatMonth(month: string): string {
  return new Intl.DateTimeFormat(localeTag(), { month: "long", year: "numeric" }).format(
    dateOf(`${month}-01`),
  );
}

export function greetingFor(now: Date): string {
  const g = messagesFor(common).greeting;
  const h = now.getHours();
  if (h < 5) return g.night;
  if (h < 12) return g.morning;
  if (h < 18) return g.afternoon;
  if (h < 22) return g.evening;
  return g.night;
}

/** "2 minutes ago"-style relative time for an instant. */
export function formatRelative(instant: string, now: Date = new Date()): string {
  const diff = Math.round((Date.parse(instant) - now.getTime()) / 60000);
  const rtf = new Intl.RelativeTimeFormat(localeTag(), { numeric: "auto" });
  if (Math.abs(diff) < 60) return rtf.format(diff, "minute");
  const hours = Math.round(diff / 60);
  if (Math.abs(hours) < 24) return rtf.format(hours, "hour");
  return rtf.format(Math.round(hours / 24), "day");
}

export function isVietnamese(): boolean {
  return activeLanguage() === "vi";
}
