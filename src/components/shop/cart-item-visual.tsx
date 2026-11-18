"use client";

import { EfootballCoinArt } from "@/components/shop/efootball-coin-art";
import { ProductImage } from "@/components/shop/product-image";
import { formatNumber } from "@/lib/utils";
import { cn } from "@/lib/utils";

type CartItemVisualProps = {
  variantId: string;
  variantName: string;
  coinAmount?: number | null;
  imageUrl?: string | null;
  useCoinArt?: boolean;
  className?: string;
  size?: "sm" | "md";
};

function showCoinArt({
  useCoinArt,
  imageUrl,
  coinAmount,
}: Pick<CartItemVisualProps, "useCoinArt" | "imageUrl" | "coinAmount">) {
  if (useCoinArt) return true;
  // Legacy cart rows (before useCoinArt was stored) still get coin art.
  return !imageUrl && coinAmount != null;
}

export function CartItemVisual({
  variantId,
  variantName,
  coinAmount,
  imageUrl,
  useCoinArt,
  className,
  size = "sm",
}: CartItemVisualProps) {
  if (showCoinArt({ useCoinArt, imageUrl, coinAmount })) {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-[8px] border border-[var(--border)] bg-[linear-gradient(165deg,#101826_0%,#162033_55%,#0f1a18_100%)]",
          size === "md" ? "h-14 w-14" : "h-12 w-12",
          className,
        )}
      >
        <EfootballCoinArt
          size="sm"
          artId={`cart-${variantId}`}
          label={
            coinAmount != null
              ? `${formatNumber(coinAmount)} Coins`
              : variantName
          }
          className="absolute inset-0"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-[8px] border border-[var(--border)] bg-white",
        size === "md" ? "h-14 w-14" : "h-12 w-12",
        className,
      )}
    >
      <ProductImage
        src={imageUrl}
        alt={variantName}
        size="thumb"
        className="h-full w-full rounded-[8px] border-0"
      />
    </div>
  );
}
