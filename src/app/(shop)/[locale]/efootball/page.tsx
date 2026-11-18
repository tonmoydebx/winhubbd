import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GameShop } from "@/components/shop/game-shop";
import { isLocale } from "@/lib/i18n/config";
import { localizePath } from "@/lib/i18n/path";
import { localeAlternates, localizedSiteUrl } from "@/lib/i18n/seo";
import { loadShopPackages } from "@/lib/shop/load-packages";
import { loadActiveShopTags } from "@/lib/shop/shop-tags";
import {
  EFOOTBALL_BUY_PATH,
  EFOOTBALL_PRICE_PATH,
} from "@/lib/shop/routes";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) return { title: "eFootball Coins" };
  const locale = localeParam;

  return {
    title: "Buy eFootball Coins in Bangladesh",
    description:
      "Buy eFootball Coins in Bangladesh with BDT pricing, bKash/Nagad payment options, and order tracking.",
    keywords: [
      "Buy eFootball Coins BD",
      "eFootball Coins Bangladesh",
      "eFootball Top Up Bangladesh",
      "eFootball Coin Buy BD",
      "eFootball Coin Price in BD",
    ],
    alternates: localeAlternates(EFOOTBALL_BUY_PATH, locale),
    openGraph: {
      title: "Buy eFootball Coins in Bangladesh | WinHub BD",
      description:
        "Transparent BDT pricing for eFootball Coin packages with tracked delivery.",
      url: localizedSiteUrl(EFOOTBALL_BUY_PATH, locale),
      images: [{ url: "/images/efootball-coins.svg" }],
    },
  };
}

export default async function EfootballBuyPage({ params }: PageProps) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const locale = localeParam;

  const [packages, tags] = await Promise.all([
    loadShopPackages(),
    loadActiveShopTags(),
  ]);

  return (
    <div>
      <div className="container-shell pt-8 md:pt-10">
        <nav className="mb-2 text-sm text-[var(--text-secondary)]">
          <Link
            href={localizePath("/", locale)}
            className="hover:text-[var(--accent)]"
          >
            Home
          </Link>
          <span className="mx-2">/</span>
          <Link
            href={localizePath("/game-top-up", locale)}
            className="hover:text-[var(--accent)]"
          >
            Game Top-Up
          </Link>
          <span className="mx-2">/</span>
          <span className="text-[var(--text-primary)]">eFootball Coins</span>
        </nav>
        <p className="text-sm text-[var(--text-secondary)]">
          Looking for prices only?{" "}
          <Link
            href={localizePath(EFOOTBALL_PRICE_PATH, locale)}
            className="text-[var(--accent)] hover:underline"
          >
            See eFootball Coin Price in BD
          </Link>
        </p>
      </div>

      <GameShop
        packages={packages}
        tags={tags}
        title="Buy eFootball Coins in Bangladesh"
        subtitle="Choose Android or iOS, select a player pack or coin amount, then purchase or add to cart."
        id="efootball-shop"
      />
    </div>
  );
}
