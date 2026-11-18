export type ShopPackage = {
  id: string;
  name: string;
  platform: string;
  coinAmount: number | null;
  priceBdt: number;
  compareAtBdt: number | null;
  isAvailable: boolean;
  imageUrl: string | null;
  productName: string;
  productSlug: string;
  productImageUrl: string | null;
  isFeatured: boolean;
  isBestSeller: boolean;
  categorySlug: string | null;
  categoryName: string | null;
  /** Shop tag key (e.g. COIN, PLAYER). */
  packTag: string;
  packTagLabel: string;
  /** True when the assigned shop tag enables animated coin art. */
  useCoinArt: boolean;
};

type VariantSource = {
  id: string;
  name: string;
  platform: string;
  coinAmount: number | null;
  priceBdt: number;
  compareAtBdt: number | null;
  isAvailable: boolean;
  imageUrl: string | null;
  shopTag?: { key: string; label: string; useCoinArt?: boolean } | null;
  product: {
    name: string;
    slug: string;
    imageUrl: string | null;
    isFeatured: boolean;
    isBestSeller: boolean;
    shopTag?: { key: string; label: string; useCoinArt?: boolean } | null;
    category?: { slug: string; name: string } | null;
  };
};

/** Resolve explicit admin tag, or infer from package data. */
export function resolvePackTag(source: {
  shopTag?: { key: string; label: string; useCoinArt?: boolean } | null;
  coinAmount?: number | null;
  name?: string | null;
  productName?: string | null;
  categorySlug?: string | null;
  categoryName?: string | null;
}): { key: string; label: string; useCoinArt: boolean } {
  if (source.shopTag?.key) {
    return {
      key: source.shopTag.key,
      label: source.shopTag.label || source.shopTag.key,
      useCoinArt: Boolean(source.shopTag.useCoinArt),
    };
  }

  const haystack = [
    source.name,
    source.productName,
    source.categorySlug,
    source.categoryName,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (haystack.includes("manager")) {
    return { key: "MANAGER", label: "Manager", useCoinArt: false };
  }
  if (source.coinAmount != null) {
    return { key: "COIN", label: "Coin", useCoinArt: true };
  }
  return { key: "PLAYER", label: "Player pack", useCoinArt: false };
}

export function toShopPackage(variant: VariantSource): ShopPackage {
  const tag = resolvePackTag({
    shopTag: variant.shopTag ?? variant.product.shopTag,
    coinAmount: variant.coinAmount,
    name: variant.name,
    productName: variant.product.name,
    categorySlug: variant.product.category?.slug,
    categoryName: variant.product.category?.name,
  });

  return {
    id: variant.id,
    name: variant.name,
    platform: variant.platform,
    coinAmount: variant.coinAmount,
    priceBdt: variant.priceBdt,
    compareAtBdt: variant.compareAtBdt,
    isAvailable: variant.isAvailable,
    imageUrl: variant.imageUrl,
    productName: variant.product.name,
    productSlug: variant.product.slug,
    productImageUrl: variant.product.imageUrl,
    isFeatured: variant.product.isFeatured,
    isBestSeller: variant.product.isBestSeller,
    categorySlug: variant.product.category?.slug ?? null,
    categoryName: variant.product.category?.name ?? null,
    packTag: tag.key,
    packTagLabel: tag.label,
    useCoinArt: tag.useCoinArt,
  };
}

export function matchesShopPlatform(item: ShopPackage, platform: string) {
  if (platform === "ALL") return true;
  return item.platform === platform || item.platform === "ALL";
}

export type ShopTagFilter = "ALL" | string;

/** Filter packages by platform + optional pack tag into one list. */
export function filterShopPackages(
  items: ShopPackage[],
  platform: string,
  tag: ShopTagFilter = "ALL",
): ShopPackage[] {
  return items.filter((item) => {
    if (!matchesShopPlatform(item, platform)) return false;
    if (tag === "ALL") return true;
    return item.packTag === tag;
  });
}

export function countByPackTag(items: ShopPackage[], tagKeys: string[]) {
  const counts: Record<string, number> = Object.fromEntries(
    tagKeys.map((key) => [key, 0]),
  );
  for (const item of items) {
    if (item.packTag in counts) counts[item.packTag] += 1;
  }
  return counts;
}
