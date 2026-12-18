/**
 * Minimal i18n: catalogs live next to the code that uses them (`defineMessages`), every catalog
 * has both languages, and TypeScript checks that Vietnamese matches the English shape. Messages
 * that take values are functions.
 */
export const LANGUAGES = ["vi", "en"] as const;
export type Language = (typeof LANGUAGES)[number];
export type LanguagePreference = Language | "system";

export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = {
  vi: "Tiếng Việt",
  en: "English",
};

const LOCALE_TAGS: Readonly<Record<Language, string>> = {
  vi: "vi-VN",
  en: "en-US",
};

export type Catalog<T> = Readonly<Record<Language, T>>;

export function defineMessages<T>(catalog: { en: T; vi: NoInfer<T> }): Catalog<T> {
  return catalog;
}

/** Picks a supported language from a BCP 47 tag such as "vi-VN". */
export function languageFromTag(tag: string | undefined): Language {
  return (tag ?? "").toLowerCase().startsWith("vi") ? "vi" : "en";
}

export function resolveLanguage(preference: LanguagePreference | undefined): Language {
  if (preference && preference !== "system") return preference;
  return languageFromTag(typeof navigator === "undefined" ? undefined : navigator.language);
}

let active: Language = resolveLanguage("system");

/** The language in use. React code should prefer `useLanguage()`, which also re-renders. */
export function activeLanguage(): Language {
  return active;
}

export function setActiveLanguage(language: Language): void {
  active = language;
  if (typeof document !== "undefined") document.documentElement.lang = language;
}

export function localeTag(language: Language = active): string {
  return LOCALE_TAGS[language];
}

/** For code outside React (notifications, formatting helpers). */
export function messagesFor<T>(catalog: Catalog<T>, language: Language = active): T {
  return catalog[language];
}
