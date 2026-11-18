import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/components/shop/product-card";
import { isLocale } from "@/lib/i18n/config";
import { localizePath } from "@/lib/i18n/path";
import { localeAlternates } from "@/lib/i18n/seo";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) return { title: "Digital Services" };
  return {
    title: "Digital Services",
    description: "Digital services from WinHub BD (winhubbd.com).",
    alternates: localeAlternates("/digital-services", localeParam),
  };
}

export default async function DigitalServicesPage({ params }: PageProps) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const locale = localeParam;

  const products = await prisma.product.findMany({
    where: {
      status: "ACTIVE",
      category: { slug: "digital-services" },
      variants: { some: { isAvailable: true } },
    },
    include: {
      variants: {
        where: { isAvailable: true },
        orderBy: { priceBdt: "asc" },
        take: 1,
      },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return (
    <div className="container-shell py-10 sm:py-12">
      <h1 className="text-3xl font-bold">Digital Services</h1>
      <p className="mt-3 max-w-2xl text-[var(--text-secondary)]">
        Digital subscriptions and services listed under the Digital Services
        category.
      </p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {products.map((product) => {
          const cheapest = product.variants[0];
          if (!cheapest) return null;
          return (
            <ProductCard
              key={product.id}
              href={localizePath(`/${product.slug}`, locale)}
              name={product.name}
              shortDescription={product.shortDescription}
              priceBdt={cheapest.priceBdt}
              compareAtBdt={cheapest.compareAtBdt}
              platform={cheapest.platform}
              coinAmount={cheapest.coinAmount}
              available={cheapest.isAvailable}
              imageUrl={product.imageUrl}
            />
          );
        })}
      </div>
      {products.length === 0 ? (
        <div className="surface mt-8 p-6 text-sm text-[var(--text-secondary)]">
          No digital services listed yet. Create a product in admin and set its
          category to Digital Services.
        </div>
      ) : null}
    </div>
  );
}
