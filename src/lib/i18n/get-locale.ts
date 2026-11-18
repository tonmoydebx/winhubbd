import { headers } from "next/headers";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { resolveLocale } from "@/lib/i18n/path";

export const LOCALE_HEADER = "x-locale";

export async function getRequestLocale(): Promise<Locale> {
  const headerStore = await headers();
  return resolveLocale(headerStore.get(LOCALE_HEADER), DEFAULT_LOCALE);
}
