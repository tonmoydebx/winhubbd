"use client";

import { Headphones } from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";

export function FloatingHelp({ whatsappUrl }: { whatsappUrl?: string | null }) {
  const { href, locale } = useLocale();
  const target = whatsappUrl || href("/support");
  const external = Boolean(whatsappUrl);
  const label = locale === "bn" ? "সাহায্য লাগবে?" : "Need help?";

  return (
    <div className="fixed bottom-5 right-4 z-50 flex items-center gap-2 sm:bottom-6 sm:right-6">
      <a
        href={target}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        className="hidden rounded-full border border-[var(--border)] bg-white px-3.5 py-2 text-[12px] font-semibold text-[var(--navy)] shadow-[var(--shadow-soft)] sm:inline-flex"
      >
        {label}
      </a>
      <a
        href={target}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        aria-label={label}
        className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-[0_10px_28px_rgba(249,115,22,0.35)] transition hover:bg-[var(--accent-hover)]"
      >
        <Headphones className="h-5 w-5" />
      </a>
    </div>
  );
}
