import Link from "next/link";
import { ProductImage } from "@/components/shop/product-image";
import { EfootballCoinArt } from "@/components/shop/efootball-coin-art";
import { localizePath } from "@/lib/i18n/path";
import type { Locale } from "@/lib/i18n/config";

export type TopupGameCard = {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  imageUrl?: string | null;
  useCoinArt?: boolean;
  minPriceBdt?: number | null;
};

export function TopupGameGrid({
  products,
  locale,
}: {
  products: TopupGameCard[];
  locale: Locale;
}) {
  return (
    <section id="topup-games" className="container-shell scroll-mt-24 py-6 sm:py-8">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
            Topup
          </p>
          <h2 className="mt-1 text-[1.35rem] font-black tracking-tight text-[var(--navy)] sm:text-[1.5rem]">
            Choose a game
          </h2>
        </div>
        <Link
          href={localizePath("/game-top-up", locale)}
          className="text-[13px] font-semibold text-[var(--accent)] hover:underline"
        >
          All packages →
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[var(--border)] bg-white px-4 py-10 text-center text-sm text-[var(--text-secondary)]">
          No games listed yet. Add an Active product in Admin → Products and
          enable “Show in Choose a game”.
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {products.map((product) => (
          <Link
            key={product.id}
            href={localizePath(`/${product.slug}`, locale)}
            className="group overflow-hidden rounded-[14px] border border-[var(--border)] bg-white shadow-[var(--shadow-soft)] transition hover:-translate-y-0.5 hover:border-[var(--accent)]"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-[linear-gradient(165deg,#fff7ed,#f3f4f6)]">
              {product.useCoinArt && !product.imageUrl ? (
                <EfootballCoinArt
                  size="md"
                  plain
                  artId={`home-${product.slug}`}
                  label="Coins"
                  className="absolute inset-0 h-full w-full"
                />
              ) : (
                <ProductImage
                  src={product.imageUrl}
                  alt={product.name}
                  size="card"
                  className="!h-full !w-full rounded-none border-0"
                  fallback={
                    <div className="flex h-full items-center justify-center p-3 text-center text-[13px] font-bold text-[var(--navy)]">
                      {product.name}
                    </div>
                  }
                />
              )}
            </div>
            <div className="p-3">
              <p className="line-clamp-2 text-[13px] font-bold leading-snug text-[var(--navy)] group-hover:text-[var(--accent)]">
                {product.name}
              </p>
              {product.shortDescription ? (
                <p className="mt-1 line-clamp-2 text-[11px] text-[var(--text-muted)]">
                  {product.shortDescription}
                </p>
              ) : null}
              {product.minPriceBdt != null ? (
                <p className="mt-2 text-[13px] font-bold text-[var(--accent)]">
                  From {product.minPriceBdt} TK
                </p>
              ) : null}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
