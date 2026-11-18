import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PLATFORM_LABELS } from "@/lib/constants";
import { isLocale } from "@/lib/i18n/config";
import { localizePath } from "@/lib/i18n/path";
import { localeAlternates } from "@/lib/i18n/seo";
import {
  EFOOTBALL_BUY_PATH,
  EFOOTBALL_PRICE_PATH,
} from "@/lib/shop/routes";
import { formatBdt, formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) return { title: "eFootball Coin Price in BD" };

  return {
    title: "eFootball Coin Price in BD",
    description:
      "Current eFootball Coin prices in Bangladesh (BDT). Compare packages for Android, iOS, and Steam.",
    keywords: [
      "eFootball Coin Price in BD",
      "eFootball Coin Price Bangladesh",
      "eFootball 130 Coins Price BD",
      "eFootball 300 Coins Price BD",
      "eFootball 550 Coins Price BD",
    ],
    alternates: localeAlternates(EFOOTBALL_PRICE_PATH, localeParam),
  };
}

export default async function EfootballPricePage({ params }: PageProps) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const locale = localeParam;

  const variants = await prisma.productVariant.findMany({
    where: {
      isAvailable: true,
      product: { status: "ACTIVE" },
    },
    include: {
      product: { select: { name: true, slug: true } },
    },
    orderBy: [{ coinAmount: "asc" }, { platform: "asc" }, { priceBdt: "asc" }],
  });

  return (
    <div className="container-shell py-12 md:py-16">
      <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] md:text-4xl">
        eFootball Coin Price in BD
      </h1>
      <p className="mt-4 max-w-2xl text-[var(--text-secondary)]">
        Live catalog prices in Bangladeshi Taka. These prices are managed from
        the admin dashboard and may change with supplier cost.
      </p>

      <div className="mt-8 overflow-x-auto border border-[var(--border)]">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-3 font-medium">Package</th>
              <th className="px-4 py-3 font-medium">Coins</th>
              <th className="px-4 py-3 font-medium">Platform</th>
              <th className="px-4 py-3 font-medium">Price (BDT)</th>
              <th className="px-4 py-3 font-medium">Compare at</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {variants.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-[var(--text-secondary)]"
                >
                  No packages available yet. Add products in the admin panel.
                </td>
              </tr>
            ) : (
              variants.map((variant) => (
                <tr key={variant.id} className="border-t border-[var(--border)]">
                  <td className="px-4 py-3 text-[var(--text-primary)]">
                    {variant.name || variant.product.name}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-primary)]">
                    {variant.coinAmount != null
                      ? formatNumber(variant.coinAmount)
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    {PLATFORM_LABELS[variant.platform] ?? variant.platform}
                  </td>
                  <td className="px-4 py-3 font-medium text-[var(--accent)]">
                    {formatBdt(variant.priceBdt)}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    {variant.compareAtBdt
                      ? formatBdt(variant.compareAtBdt)
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={localizePath(
                        `${EFOOTBALL_BUY_PATH}?platform=${variant.platform.toLowerCase()}`,
                        locale,
                      )}
                      className="text-[var(--accent)] hover:underline"
                    >
                      Buy
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
