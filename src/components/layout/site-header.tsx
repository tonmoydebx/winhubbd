"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingCart, X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import type { StoreNavItem } from "@/lib/navigation";
import { useCart } from "@/components/cart/cart-provider";
import { LanguageToggle } from "@/components/i18n/language-toggle";
import { useLocale } from "@/components/i18n/locale-provider";
import { SiteBrand } from "@/components/layout/site-brand";
import { stripLocale } from "@/lib/i18n/path";
import { cn } from "@/lib/utils";

export function SiteHeader({
  userName,
  navItems,
}: {
  userName?: string | null;
  navItems: StoreNavItem[];
}) {
  const pathname = usePathname();
  const barePath = stripLocale(pathname || "/");
  const { count, openCart } = useCart();
  const { dict, href } = useLocale();
  const [open, setOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  function localizedHref(path: string) {
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return href(path);
  }

  function isActive(itemHref: string) {
    const bareHref = stripLocale(itemHref);
    if (bareHref === "/") return barePath === "/";
    return barePath === bareHref || barePath.startsWith(`${bareHref}/`);
  }

  const primaryLinks = [
    { href: href("/game-top-up"), label: "Topup" },
    { href: href("/track-order"), label: "Track" },
    { href: href("/support"), label: "Contact" },
    ...navItems
      .filter((item) => {
        const bare = stripLocale(item.href);
        return !["/", "/game-top-up", "/track-order", "/support"].includes(bare);
      })
      .slice(0, 2)
      .map((item) => ({ href: localizedHref(item.href), label: item.label })),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-white">
      <div className="container-shell flex h-14 items-center gap-3 sm:h-16">
        <SiteBrand />

        <nav className="ml-auto hidden items-center gap-5 md:flex">
          {primaryLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "text-[14px] font-semibold text-[var(--navy)] transition-colors hover:text-[var(--accent)]",
                isActive(link.href) && "text-[var(--accent)]",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2 md:ml-4">
          <LanguageToggle className="hidden sm:inline-flex" />

          <button
            type="button"
            onClick={openCart}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] text-[var(--navy)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            aria-label={`${dict.header.cart}${count > 0 ? `, ${count}` : ""}`}
          >
            <ShoppingCart className="h-4 w-4" />
            {count > 0 ? (
              <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-white">
                {count}
              </span>
            ) : null}
          </button>

          <Link
            href={userName ? href("/account") : href("/login")}
            className="hidden rounded-[8px] bg-[var(--accent)] px-4 py-2 text-[13px] font-bold text-white hover:bg-[var(--accent-hover)] sm:inline-flex"
          >
            {userName ? dict.header.account : dict.header.signIn}
          </Link>

          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--border)] text-[var(--navy)] md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={dict.header.menu}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div
        id={menuId}
        className={cn(
          "border-t border-[var(--border)] bg-white md:hidden",
          open ? "block" : "hidden",
        )}
      >
        <div className="container-shell space-y-1 py-3">
          {primaryLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className={cn(
                "block rounded-[8px] px-3 py-2.5 text-sm font-semibold",
                isActive(link.href)
                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "text-[var(--navy)]",
              )}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href={userName ? href("/account") : href("/login")}
            onClick={() => setOpen(false)}
            className="mt-2 flex items-center justify-center rounded-[8px] bg-[var(--accent)] px-3 py-2.5 text-sm font-bold text-white"
          >
            {userName ? dict.header.myAccount : dict.header.signIn}
          </Link>
          <div className="flex items-center justify-between px-1 pt-2 sm:hidden">
            <span className="text-[12px] font-semibold text-[var(--text-muted)]">
              {dict.lang.switchTo}
            </span>
            <LanguageToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
