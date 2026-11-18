import { prisma } from "@/lib/prisma";

export type ShopTagOption = {
  id: string;
  key: string;
  label: string;
};

/** Active tags for storefront filters and product forms. */
export async function loadActiveShopTags(): Promise<ShopTagOption[]> {
  return prisma.shopTag.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
    select: { id: true, key: true, label: true },
  });
}

/** All tags for admin management (including inactive). */
export async function loadAllShopTags() {
  return prisma.shopTag.findMany({
    orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
    include: { _count: { select: { products: true } } },
  });
}

/** Normalize a label into a stable KEY (PLAYER, NEW_OFFER, …). */
export function shopTagKeyFromLabel(label: string, fallback = "") {
  const raw = (fallback || label)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return raw.slice(0, 40);
}
