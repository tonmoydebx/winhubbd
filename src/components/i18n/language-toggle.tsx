"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALES, type Locale } from "@/lib/i18n/config";
import { localizePath, stripLocale } from "@/lib/i18n/path";
import { useLocale } from "@/components/i18n/locale-provider";
import { cn } from "@/lib/utils";

export function LanguageToggle({ className }: { className?: string }) {
  const pathname = usePathname() || "/";
  const { locale, dict } = useLocale();
  const bare = stripLocale(pathname);

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--bg-primary)] p-0.5 text-[11px] font-semibold tracking-wide",
        className,
      )}
      role="group"
      aria-label={dict.lang.switchTo}
    >
      {LOCALES.map((code) => {
        const active = code === locale;
        return (
          <Link
            key={code}
            href={localizePath(bare, code as Locale)}
            hrefLang={code}
            className={cn(
              "rounded-full px-2.5 py-1 transition",
              active
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--text-muted)] hover:text-[var(--navy)]",
            )}
            aria-current={active ? "true" : undefined}
          >
            {code === "bn" ? "বাং" : "EN"}
          </Link>
        );
      })}
    </div>
  );
}
