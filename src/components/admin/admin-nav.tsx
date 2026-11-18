"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CreditCard,
  FileText,
  LayoutDashboard,
  ListTree,
  Megaphone,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Tags,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = {
  dashboard: LayoutDashboard,
  orders: ShoppingBag,
  products: Package,
  tags: Tags,
  menus: ListTree,
  customers: Users,
  coupons: Tag,
  blog: BookOpen,
  seo: Search,
  content: Megaphone,
  payments: CreditCard,
  settings: Settings,
  default: FileText,
} as const;

export type AdminNavItem = {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  strict?: boolean;
};

export type AdminNavGroup = {
  title: string;
  items: AdminNavItem[];
};

export function AdminNav({ groups }: { groups: AdminNavGroup[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:gap-5 lg:overflow-visible lg:pb-0">
      {groups.map((group) => (
        <div key={group.title} className="contents lg:block">
          <p className="mb-1.5 hidden px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)] lg:block">
            {group.title}
          </p>
          <div className="contents gap-1 lg:flex lg:flex-col lg:gap-0.5">
            {group.items.map((item) => {
              const Icon = ICONS[item.icon] ?? ICONS.default;
              const active =
                item.href === "/mainadmin_panel"
                  ? pathname === "/mainadmin_panel"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 whitespace-nowrap rounded-[10px] px-3 py-2.5 text-[13px] font-semibold transition-colors",
                    active
                      ? "bg-[var(--accent)] text-white shadow-[0_8px_18px_rgba(13,92,77,0.22)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--navy)]",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
