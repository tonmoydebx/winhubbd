import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isLocale } from "@/lib/i18n/config";
import { localizePath } from "@/lib/i18n/path";
import { localeAlternates } from "@/lib/i18n/seo";
import { formatBdt } from "@/lib/utils";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) return { title: "Offers" };
  return {
    title: "Offers",
    description:
      "Current WinHub BD offers and discounted eFootball packages.",
    alternates: localeAlternates("/offers", localeParam),
  };
}

export default async function OffersPage({ params }: PageProps) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const locale = localeParam;

  const discounted = await prisma.productVariant.findMany({
    where: {
      isAvailable: true,
      compareAtBdt: { not: null },
      product: { status: "ACTIVE" },
    },
    include: { product: true },
    orderBy: { priceBdt: "asc" },
    take: 24,
  });

  const offers = discounted.filter(
    (v) => v.compareAtBdt && v.compareAtBdt > v.priceBdt,
  );

  return (
    <div className="container-shell py-12">
      <h1 className="text-3xl font-bold">Offers</h1>
      <p className="mt-3 text-[var(--text-secondary)]">
        Packages with an optional compare-at price set in the admin dashboard.
      </p>
      <div className="mt-8 grid gap-3">
        {offers.length === 0 && (
          <div className="surface p-6 text-sm text-[var(--text-secondary)]">
            No active discounted packages right now.
          </div>
        )}
        {offers.map((variant) => (
          <Link
            key={variant.id}
            href={localizePath(
              `/${variant.product.slug}?platform=${variant.platform.toLowerCase()}&variant=${variant.id}`,
              locale,
            )}
            className="surface flex items-center justify-between p-4 text-sm hover:border-[var(--accent)]"
          >
            <span>
              {variant.product.name} · {variant.name} · {variant.platform}
            </span>
            <span>
              <span className="text-[var(--accent)]">
                {formatBdt(variant.priceBdt)}
              </span>
              <span className="ml-2 text-[var(--text-secondary)] line-through">
                {formatBdt(variant.compareAtBdt!)}
              </span>
            </span>
          </Link>
        ))}
      </div>
      <p className="mt-6 text-sm text-[var(--text-secondary)]">
        Coupon tip: try <code className="text-[var(--accent)]">WELCOME50</code>{" "}
        on eligible orders during checkout.
      </p>
    </div>
  );
}
