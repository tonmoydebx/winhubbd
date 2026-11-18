"use client";

import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";
import { useLocaleOptional } from "@/components/i18n/locale-provider";
import { cn } from "@/lib/utils";

export function SiteBrand({
  href,
  compact = false,
  className,
}: {
  href?: string;
  compact?: boolean;
  className?: string;
}) {
  const localeCtx = useLocaleOptional();
  const homeHref = href ?? localeCtx?.href("/") ?? "/";

  return (
    <Link
      href={homeHref}
      className={cn(
        "group inline-flex min-w-0 shrink-0 items-center gap-2.5",
        className,
      )}
    >
      <span
        className={cn(
          "relative inline-flex shrink-0 rotate-45 items-center justify-center rounded-[6px] bg-[var(--accent)] shadow-sm",
          compact ? "h-7 w-7" : "h-8 w-8 sm:h-9 sm:w-9",
        )}
        aria-hidden
      >
        <span className="-rotate-45 text-[10px] font-black tracking-tight text-white sm:text-[11px]">
          WH
        </span>
      </span>

      <span
        className={cn(
          "min-w-0 truncate font-black uppercase tracking-[0.04em] text-[var(--accent)]",
          compact ? "text-[0.95rem]" : "text-[1.05rem] sm:text-[1.15rem]",
        )}
      >
        WinHub <span className="text-[var(--navy)]">BD</span>
        <span className="sr-only">{SITE_NAME}</span>
      </span>
    </Link>
  );
}
