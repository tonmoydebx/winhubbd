import { prisma } from "@/lib/prisma";

export type StoreNavChild = {
  id: string;
  label: string;
  href: string;
  badge: string | null;
};

export type StoreNavItem = {
  id: string;
  label: string;
  href: string;
  badge: string | null;
  children: StoreNavChild[];
};

const FALLBACK_NAV: StoreNavItem[] = [
  { id: "shop", label: "Shop", href: "/game-top-up", badge: null, children: [] },
  { id: "offers", label: "Offers", href: "/offers", badge: "Sale", children: [] },
  { id: "track", label: "Track", href: "/track-order", badge: null, children: [] },
  { id: "blog", label: "Blog", href: "/blog", badge: null, children: [] },
  { id: "support", label: "Support", href: "/support", badge: null, children: [] },
];

export async function getStoreNav(): Promise<StoreNavItem[]> {
  const items = await prisma.navItem.findMany({
    where: { isActive: true, parentId: null },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      children: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true, label: true, href: true, badge: true },
      },
    },
  });

  if (items.length === 0) return FALLBACK_NAV;

  return items.map((item) => ({
    id: item.id,
    label: item.label,
    href: item.href,
    badge: item.badge,
    children: item.children,
  }));
}
