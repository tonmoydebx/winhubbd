import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n/config";
import { LOCALES } from "@/lib/i18n/config";
import { localizePath, stripLocale } from "@/lib/i18n/path";
import { siteUrl } from "@/lib/utils";

/** Canonical + hreflang alternates for a storefront path. */
export function localeAlternates(
  path: string,
  locale: Locale,
): NonNullable<Metadata["alternates"]> {
  const bare = stripLocale(path.startsWith("/") ? path : `/${path}`);
  const languages: Record<string, string> = {
    "x-default": localizePath(bare, "en"),
  };
  for (const code of LOCALES) {
    languages[code] = localizePath(bare, code);
  }
  return {
    canonical: localizePath(bare, locale),
    languages,
  };
}

export function localizedSiteUrl(path: string, locale: Locale) {
  return siteUrl(localizePath(path, locale));
}
