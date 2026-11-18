export const LOCALES = ["en", "bn"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "bn";
}

export function localeLabel(locale: Locale) {
  return locale === "bn" ? "বাং" : "EN";
}
