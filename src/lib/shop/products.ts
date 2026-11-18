import { prisma } from "@/lib/prisma";
import type { PlatformType } from "@prisma/client";
import { EFOOTBALL_PRODUCT_SLUG } from "@/lib/shop/routes";

/** Flagship product lookup (seed slug), with fallback to any active product. */
export async function getEfootballProduct() {
  const include = {
    variants: {
      where: { isAvailable: true },
      orderBy: [{ sortOrder: "asc" as const }, { priceBdt: "asc" as const }],
    },
    faqs: { orderBy: { sortOrder: "asc" as const } },
    category: true,
  };

  const flagged = await prisma.product.findUnique({
    where: { slug: EFOOTBALL_PRODUCT_SLUG },
    include,
  });
  if (flagged && flagged.status === "ACTIVE") return flagged;

  return prisma.product.findFirst({
    where: { status: "ACTIVE" },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
    include,
  });
}

export async function getProductBySlug(slug: string) {
  return prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    include: {
      variants: {
        orderBy: [{ sortOrder: "asc" }, { priceBdt: "asc" }],
        include: {
          shopTag: {
            select: {
              id: true,
              key: true,
              label: true,
              useCoinArt: true,
              sortOrder: true,
            },
          },
        },
      },
      faqs: { orderBy: { sortOrder: "asc" } },
      category: true,
      shopTag: {
        select: {
          id: true,
          key: true,
          label: true,
          useCoinArt: true,
          sortOrder: true,
        },
      },
      reviews: {
        where: { status: "APPROVED", isVerified: true },
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });
}

export function filterVariantsByPlatform<
  T extends { platform: PlatformType },
>(variants: T[], platform?: string | null) {
  if (!platform) return variants;
  const normalized = platform.toUpperCase() as PlatformType;
  return variants.filter(
    (v) => v.platform === normalized || v.platform === "ALL",
  );
}
