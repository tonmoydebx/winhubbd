import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ProductImage } from "@/components/shop/product-image";
import { formatBdt, formatNumber, discountPercent } from "@/lib/utils";
import { PLATFORM_LABELS } from "@/lib/constants";

type ProductCardProps = {
  href: string;
  name: string;
  shortDescription?: string | null;
  priceBdt: number;
  compareAtBdt?: number | null;
  platform?: string;
  coinAmount?: number | null;
  available?: boolean;
  imageUrl?: string | null;
  /** Show "From" before price when the card represents a product with multiple packages */
  pricePrefix?: string;
};

export function ProductCard({
  href,
  name,
  shortDescription,
  priceBdt,
  compareAtBdt,
  platform,
  coinAmount,
  available = true,
  imageUrl,
  pricePrefix,
}: ProductCardProps) {
  const discount = discountPercent(priceBdt, compareAtBdt);

  return (
    <Link
      href={href}
      className="group block overflow-hidden rounded-[12px] border border-[var(--border)] bg-white shadow-[var(--shadow-soft)] transition-all hover:border-[var(--accent)]/40 hover:shadow-md"
    >
      <div className="relative">
        <ProductImage
          src={imageUrl}
          alt={name}
          size="card"
          className="rounded-none border-0 border-b border-[var(--border)]"
          fallback={
            <div>
              <p className="font-[family-name:var(--font-display)] text-3xl font-semibold text-[var(--navy)]">
                {coinAmount != null ? formatNumber(coinAmount) : "•"}
              </p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--text-muted)]">
                Coins
              </p>
            </div>
          }
        />
        {discount ? (
          <span className="absolute right-3 top-3 z-10 rounded-md bg-[var(--accent)] px-2 py-0.5 text-[11px] font-bold text-white">
            -{discount}%
          </span>
        ) : null}
      </div>

      <div className="p-4">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {platform ? (
            <Badge>{PLATFORM_LABELS[platform] ?? platform}</Badge>
          ) : null}
          <Badge
            className={
              available
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-red-200 bg-red-50 text-red-700"
            }
          >
            {available ? "Available" : "Unavailable"}
          </Badge>
        </div>
        <h3 className="text-[15px] font-semibold text-[var(--navy)] group-hover:text-[var(--accent)]">
          {name}
        </h3>
        {shortDescription ? (
          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[var(--text-secondary)]">
            {shortDescription}
          </p>
        ) : null}
        <div className="mt-4 flex items-baseline gap-2">
          {pricePrefix ? (
            <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              {pricePrefix}
            </span>
          ) : null}
          <span className="text-lg font-bold text-[var(--navy)]">
            {formatBdt(priceBdt)}
          </span>
          {compareAtBdt && compareAtBdt > priceBdt ? (
            <span className="text-sm text-[var(--text-muted)] line-through">
              {formatBdt(compareAtBdt)}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
