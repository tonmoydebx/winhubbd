"use client";

import Link from "next/link";
import { useLocale } from "@/components/i18n/locale-provider";
import { SITE_NAME } from "@/lib/constants";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function HomeHero() {
  const { dict, href } = useLocale();

  return (
    <section className="border-b border-[var(--border)] bg-white">
      <div className="container-shell flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:py-8">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
            {dict.hero.eyebrow}
          </p>
          <h1 className="mt-1 text-[1.65rem] font-black tracking-tight text-[var(--navy)] sm:text-[2rem]">
            {SITE_NAME}
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)] sm:text-[15px]">
            {dict.hero.subhead} — {dict.hero.copy}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="#topup-games"
            className={cn(buttonVariants(), "min-w-[8.5rem]")}
          >
            {dict.hero.cta}
          </a>
          <Link
            href={href("/game-top-up")}
            className={cn(
              buttonVariants({ variant: "secondary" }),
              "min-w-[8.5rem]",
            )}
          >
            All packages
          </Link>
        </div>
      </div>
    </section>
  );
}
