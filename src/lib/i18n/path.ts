import {
  DEFAULT_LOCALE,
  isLocale,
  LOCALES,
  type Locale,
} from "@/lib/i18n/config";

/** Strip leading /en or /bn from a pathname. */
export function stripLocale(pathname: string): string {
  const parts = pathname.split("/");
  if (parts.length > 1 && isLocale(parts[1])) {
    const rest = parts.slice(2).join("/");
    return rest ? `/${rest}` : "/";
  }
  return pathname || "/";
}

/** Prefix a storefront path with the active locale. */
export function localizePath(path: string, locale: Locale): string {
  if (!path) return `/${locale}`;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("#")) return path;

  const [pathnamePart, query = ""] = path.split("?");
  const clean = pathnamePart.startsWith("/")
    ? pathnamePart
    : `/${pathnamePart}`;
  const stripped = stripLocale(clean);
  const localized =
    stripped === "/" ? `/${locale}` : `/${locale}${stripped}`;
  return query ? `${localized}?${query}` : localized;
}

export function getLocaleFromPathname(pathname: string): Locale | null {
  const segment = pathname.split("/").filter(Boolean)[0];
  return isLocale(segment) ? segment : null;
}

export function resolveLocale(
  candidate: string | null | undefined,
  fallback: Locale = DEFAULT_LOCALE,
): Locale {
  return isLocale(candidate) ? candidate : fallback;
}

export { LOCALES };
