import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GameShop } from "@/components/shop/game-shop";
import { isLocale } from "@/lib/i18n/config";
import { localeAlternates } from "@/lib/i18n/seo";
import { loadShopPackages } from "@/lib/shop/load-packages";
import type { ShopPackage } from "@/lib/shop/package-groups";
import { loadActiveShopTags } from "@/lib/shop/shop-tags";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) return { title: "Game Top-Up Bangladesh" };
  return {
    title: "Game Top-Up Bangladesh",
    description:
      "Browse gaming top-up packages in Bangladesh with transparent BDT pricing.",
    alternates: localeAlternates("/game-top-up", localeParam),
  };
}

export default async function GameTopUpPage({
  params,
  searchParams,
}: PageProps) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();

  const { q } = await searchParams;
  const query = q?.trim() ?? "";
  const queryLower = query.toLowerCase();

  const [packages, tags] = await Promise.all([
    loadShopPackages(),
    loadActiveShopTags(),
  ]);
  const filtered: ShopPackage[] = query
    ? packages.filter((variant) => {
        const haystack = [
          variant.name,
          variant.productName,
          variant.productSlug,
          variant.categoryName ?? "",
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(queryLower);
      })
    : packages;

  return (
    <div className="pt-2">
      {query ? (
        <div className="container-shell pt-8 pb-2">
          <p className="text-sm text-[var(--text-secondary)]">
            Showing results for{" "}
            <span className="font-semibold text-[var(--navy)]">
              &ldquo;{query}&rdquo;
            </span>
          </p>
        </div>
      ) : null}
      <GameShop
        packages={filtered}
        tags={tags}
        title="Game Top-Up Bangladesh"
        subtitle={
          query
            ? `Packages matching “${query}”.`
            : "Browse all packages by platform and tag."
        }
      />
    </div>
  );
}
