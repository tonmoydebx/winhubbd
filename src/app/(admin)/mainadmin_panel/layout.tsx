import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink, Store } from "lucide-react";
import { auth, signOut } from "@/lib/auth";
import { ADMIN_BASE, adminPath } from "@/lib/admin/paths";
import { SITE_NAME } from "@/lib/constants";
import {
  AdminNav,
  type AdminNavGroup,
  type AdminNavItem,
} from "@/components/admin/admin-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Admin Panel",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const NAV_GROUPS: (Omit<AdminNavGroup, "items"> & {
  items: (AdminNavItem & { strict?: boolean })[];
})[] = [
  {
    title: "Overview",
    items: [{ href: adminPath(), label: "Home", icon: "dashboard" }],
  },
  {
    title: "Sales",
    items: [
      { href: adminPath("/orders"), label: "Orders", icon: "orders" },
      { href: adminPath("/payments"), label: "Payments", icon: "payments" },
      { href: adminPath("/customers"), label: "Customers", icon: "customers" },
    ],
  },
  {
    title: "Catalog",
    items: [
      {
        href: adminPath("/products"),
        label: "Products",
        icon: "products",
        strict: true,
      },
      {
        href: adminPath("/tags"),
        label: "Shop tags",
        icon: "tags",
        strict: true,
      },
      {
        href: adminPath("/coupons"),
        label: "Coupons",
        icon: "coupons",
        strict: true,
      },
    ],
  },
  {
    title: "Storefront",
    items: [
      { href: adminPath("/menus"), label: "Menus", icon: "menus", strict: true },
      { href: adminPath("/content"), label: "Content", icon: "content" },
      { href: adminPath("/blog"), label: "Blog", icon: "blog" },
      { href: adminPath("/seo"), label: "SEO", icon: "seo", strict: true },
    ],
  },
  {
    title: "System",
    items: [
      {
        href: adminPath("/settings"),
        label: "Settings",
        icon: "settings",
        strict: true,
      },
    ],
  },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const user = session?.user;

  if (!user || (user.role !== "ADMIN" && user.role !== "SUPPORT")) {
    redirect(`/login?callbackUrl=${ADMIN_BASE}`);
  }

  const groups = NAV_GROUPS.map((group) => ({
    title: group.title,
    items: group.items.filter(
      (item) => !item.strict || user.role === "ADMIN",
    ),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="admin-shell flex min-h-screen flex-col lg:flex-row">
      <aside className="admin-sidebar border-b p-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[268px] lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r lg:p-5">
        <div className="mb-4 flex items-center justify-between gap-3 lg:mb-6 lg:block">
          <Link href={ADMIN_BASE} className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--navy)] text-[12px] font-bold tracking-wide text-white shadow-sm">
              WH
            </span>
            <div className="leading-tight">
              <p className="font-[family-name:var(--font-display)] text-[15px] font-semibold text-[var(--navy)]">
                {SITE_NAME}
              </p>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                Admin
              </p>
            </div>
          </Link>
          <Badge className="border-emerald-200 bg-emerald-50 text-emerald-800 lg:mt-3">
            {user.role}
          </Badge>
        </div>

        <div className="mb-4 hidden rounded-[12px] border border-[var(--border)] bg-[var(--bg-primary)]/70 px-3 py-2.5 lg:block">
          <p className="flex items-center gap-2 text-[12px] font-semibold text-[var(--navy)]">
            <Store className="h-3.5 w-3.5 text-[var(--accent)]" />
            Online store
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            Edit products, orders, and payments here.
          </p>
        </div>

        <div className="min-h-0 flex-1 lg:overflow-y-auto">
          <AdminNav groups={groups} />
        </div>

        <div className="mt-auto hidden border-t border-[var(--border)] pt-4 lg:mt-5 lg:block">
          <p className="truncate text-sm font-semibold text-[var(--navy)]">
            {user.name ?? "Admin"}
          </p>
          <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
            {user.email}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href={adminPath("/settings")}
              className="rounded-[8px] border border-[var(--border)] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[var(--navy)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Settings
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--border)] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[var(--navy)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Store
              <ExternalLink className="h-3 w-3" />
            </Link>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <Button type="submit" size="sm" variant="ghost" className="h-8 px-2.5 text-[11px]">
                Log out
              </Button>
            </form>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="admin-topbar sticky top-0 z-20 flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-[var(--navy)]">
              Manage your shop
            </p>
            <p className="hidden text-[12px] text-[var(--text-muted)] sm:block">
              Orders · Catalog · Payments · Settings
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              href={adminPath("/orders")}
              className="rounded-[8px] border border-[var(--border)] bg-white px-3 py-1.5 text-[12px] font-semibold text-[var(--navy)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Orders
            </Link>
            <Link
              href={adminPath("/products")}
              className="rounded-[8px] border border-[var(--border)] bg-white px-3 py-1.5 text-[12px] font-semibold text-[var(--navy)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Products
            </Link>
            <Link
              href={adminPath("/settings")}
              className="rounded-[8px] border border-[var(--border)] bg-white px-3 py-1.5 text-[12px] font-semibold text-[var(--navy)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Settings
            </Link>
            <Link
              href="/game-top-up"
              className="rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              Open shop
            </Link>
          </div>
        </header>
        <main className="admin-main min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
