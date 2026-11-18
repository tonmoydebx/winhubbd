import { prisma } from "@/lib/prisma";
import { toShopPackage, type ShopPackage } from "@/lib/shop/package-groups";

/** Active available packages for the storefront shop (home + game-top-up). */
export async function loadShopPackages(): Promise<ShopPackage[]> {
  const variants = await prisma.productVariant.findMany({
    where: {
      isAvailable: true,
      product: { status: "ACTIVE" },
    },
    include: {
      shopTag: { select: { key: true, label: true, useCoinArt: true } },
      product: {
        include: {
          category: { select: { slug: true, name: true } },
          shopTag: { select: { key: true, label: true, useCoinArt: true } },
        },
      },
    },
    orderBy: [
      { product: { sortOrder: "asc" } },
      { sortOrder: "asc" },
      { priceBdt: "asc" },
    ],
  });

  return variants.map(toShopPackage);
}
