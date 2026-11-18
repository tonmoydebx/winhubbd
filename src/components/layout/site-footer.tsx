"use client";

import Link from "next/link";
import { SITE_DOMAIN, SITE_NAME } from "@/lib/constants";
import { useLocale } from "@/components/i18n/locale-provider";
import { SiteBrand } from "@/components/layout/site-brand";

export function SiteFooter() {
  const { dict, href } = useLocale();

  const footerColumns = [
    {
      title: dict.footer.help,
      links: [
        { href: href("/track-order"), label: dict.footer.trackOrder },
        { href: href("/support"), label: dict.footer.contact },
        { href: href("/#game-shop"), label: dict.footer.shopCoins },
      ],
    },
    {
      title: dict.footer.policies,
      links: [
        { href: href("/policies/terms"), label: dict.footer.terms },
        { href: href("/policies/refund"), label: dict.footer.refund },
        { href: href("/policies/privacy"), label: dict.footer.privacy },
        { href: href("/policies/delivery"), label: dict.footer.delivery },
      ],
    },
  ];

  return (
    <footer className="mt-auto border-t border-[var(--border)] bg-white">
      <div className="container-shell grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-3 lg:py-12">
        <div>
          <div className="mb-3">
            <SiteBrand compact />
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
            {dict.footer.blurb}
          </p>
        </div>
        {footerColumns.map((column) => (
          <div key={column.title}>
            <h3 className="mb-3 text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--navy)]">
              {column.title}
            </h3>
            <ul className="space-y-2.5">
              {column.links.map((link) => (
                <li key={`${column.title}-${link.href}`}>
                  <Link
                    href={link.href}
                    className="text-sm text-[var(--text-secondary)] hover:text-[var(--accent)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div
        className="border-t border-[var(--border)] px-4 py-4 text-center text-xs text-[var(--text-muted)]"
        suppressHydrationWarning
      >
        © {new Date().getFullYear()} {SITE_NAME} · {SITE_DOMAIN}
      </div>
    </footer>
  );
}
