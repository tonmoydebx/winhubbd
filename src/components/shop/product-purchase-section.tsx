"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Zap } from "lucide-react";
import { EfootballCoinArt } from "@/components/shop/efootball-coin-art";
import { ProductImage } from "@/components/shop/product-image";
import { PurchasePanel } from "@/components/shop/purchase-panel";
import { formatNumber } from "@/lib/utils";

type PackTag = {
  id?: string;
  key: string;
  label: string;
  useCoinArt?: boolean;
  sortOrder?: number;
};

type Variant = {
  id: string;
  name: string;
  platform: string;
  coinAmount: number | null;
  priceBdt: number;
  compareAtBdt: number | null;
  isAvailable: boolean;
  imageUrl?: string | null;
  shopTag?: PackTag | null;
};

function pickInitialVariant(
  variants: Variant[],
  initialPlatform?: string,
  initialVariantId?: string,
) {
  if (initialVariantId) {
    const byId = variants.find((v) => v.id === initialVariantId);
    if (byId) return byId;
  }
  const platform = initialPlatform?.toUpperCase();
  if (platform && platform !== "ALL") {
    const byPlatform = variants.find(
      (v) => v.platform === platform || v.platform === "ALL",
    );
    if (byPlatform) return byPlatform;
  }
  return variants[0];
}

export function ProductPurchaseSection({
  productName,
  productSlug,
  productImageUrl,
  useCoinArt = false,
  productShopTag,
  categoryLabel,
  shortDescription,
  platforms,
  variants,
  initialPlatform,
  initialVariantId,
  badgeText = "Fast top-up after payment verify",
  footer,
}: {
  productName: string;
  productSlug: string;
  productImageUrl?: string | null;
  useCoinArt?: boolean;
  productShopTag?: PackTag | null;
  categoryLabel?: string;
  shortDescription?: string | null;
  platforms: string[];
  variants: Variant[];
  initialPlatform?: string;
  initialVariantId?: string;
  badgeText?: string;
  footer?: ReactNode;
}) {
  const initial = useMemo(
    () => pickInitialVariant(variants, initialPlatform, initialVariantId),
    [variants, initialPlatform, initialVariantId],
  );

  const [selected, setSelected] = useState<Variant | undefined>(initial);
  const [activeImage, setActiveImage] = useState(
    initial?.imageUrl || productImageUrl || null,
  );

  const showCoin =
    useCoinArt ||
    (!activeImage &&
      (selected?.coinAmount != null ||
        variants.some((variant) => variant.coinAmount != null)));

  const coinLabel =
    selected?.coinAmount != null
      ? `${formatNumber(selected.coinAmount)} Coins`
      : "eFootball Coins";

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="overflow-hidden rounded-[16px] border border-[var(--border)] bg-white shadow-[var(--shadow-soft)]">
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
          <div
            className={
              showCoin && !activeImage
                ? "relative mx-auto h-[112px] w-[112px] shrink-0 overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--bg-primary)] sm:mx-0 sm:h-[128px] sm:w-[128px]"
                : "relative mx-auto aspect-[3/4] h-[148px] w-auto shrink-0 overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--bg-primary)] sm:mx-0 sm:h-[168px]"
            }
          >
            {showCoin && !activeImage ? (
              <EfootballCoinArt
                size="md"
                plain
                artId={`product-${productSlug}`}
                label={coinLabel}
                className="absolute inset-0 h-full w-full"
              />
            ) : (
              <ProductImage
                src={activeImage}
                alt={productName}
                size="thumb"
                className="!absolute inset-0 !h-full !w-full rounded-none border-0"
                fallback={
                  <div className="flex h-full items-center justify-center p-2 text-center text-[11px] font-semibold text-[var(--navy)]">
                    {productName}
                  </div>
                }
              />
            )}
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            {categoryLabel ? (
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
                {categoryLabel}
              </p>
            ) : null}
            <h1 className="mt-1 font-[family-name:var(--font-display)] text-[1.55rem] font-semibold leading-tight tracking-tight text-[var(--navy)] sm:text-[1.85rem]">
              {productName}
            </h1>
            {shortDescription ? (
              <p className="mt-1.5 line-clamp-2 text-[14px] text-[var(--text-secondary)]">
                {shortDescription}
              </p>
            ) : null}
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1.5 text-[12px] font-semibold text-[var(--accent)]">
              <Zap className="h-3.5 w-3.5" />
              {badgeText}
            </div>
          </div>
        </div>
      </section>

      {variants.length > 0 ? (
        <PurchasePanel
          productName={productName}
          productSlug={productSlug}
          imageUrl={productImageUrl}
          productShopTag={productShopTag}
          variants={variants}
          initialPlatform={initialPlatform}
          initialVariantId={initialVariantId}
          onVariantChange={(variant) => {
            setSelected(variant);
            setActiveImage(variant.imageUrl || productImageUrl || null);
          }}
        />
      ) : (
        <div className="rounded-[16px] border border-[var(--border)] bg-white p-5 text-sm text-[var(--text-secondary)]">
          No packages are available for this product right now.
        </div>
      )}

      {footer}
    </div>
  );
}
