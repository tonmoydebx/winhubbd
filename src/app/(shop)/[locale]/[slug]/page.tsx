import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock3, Truck } from "lucide-react";
import { ProductPurchaseSection } from "@/components/shop/product-purchase-section";
import { isLocale } from "@/lib/i18n/config";
import { localizePath } from "@/lib/i18n/path";
import { localeAlternates, localizedSiteUrl } from "@/lib/i18n/seo";
import { getProductBySlug } from "@/lib/shop/products";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ platform?: string; variant?: string }>;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: localeParam, slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product" };
  const locale = isLocale(localeParam) ? localeParam : "en";

  return {
    title: product.seoTitle ?? product.name,
    description:
      product.seoDescription ??
      product.shortDescription ??
      `Buy ${product.name} in Bangladesh with BDT pricing.`,
    alternates: localeAlternates(`/${product.slug}`, locale),
  };
}

export default async function ProductPage({ params, searchParams }: PageProps) {
  const [{ locale: localeParam, slug }, query] = await Promise.all([
    params,
    searchParams,
  ]);
  if (!isLocale(localeParam)) notFound();
  const locale = localeParam;
  const [product, settings] = await Promise.all([
    getProductBySlug(slug),
    getSettings(),
  ]);

  if (!product) notFound();

  const availableVariants = product.variants.filter((v) => v.isAvailable);
  const platforms = Array.from(
    new Set(availableVariants.map((v) => v.platform)),
  );

  const jsonLdImages = Array.from(
    new Set(
      [
        product.imageUrl,
        ...availableVariants.map((v) => v.imageUrl),
      ].filter((url): url is string => Boolean(url)),
    ),
  ).map((url) => siteUrl(url));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.seoDescription ?? product.shortDescription,
    image: jsonLdImages.length ? jsonLdImages : undefined,
    brand: { "@type": "Brand", name: "WinHub BD" },
    offers: availableVariants.map((variant) => ({
      "@type": "Offer",
      priceCurrency: "BDT",
      price: variant.priceBdt,
      availability: "https://schema.org/InStock",
      sku: variant.sku,
      url: localizedSiteUrl(
        `/${product.slug}?platform=${variant.platform.toLowerCase()}&variant=${variant.id}`,
        locale,
      ),
    })),
  };

  const delivery =
    product.deliveryInfo ?? settings.delivery_policy_summary;
  const eta = product.estimatedDelivery ?? settings.estimated_delivery;

  return (
    <div className="container-shell py-6 sm:py-8 lg:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav className="mb-5 text-[13px] text-[var(--text-secondary)]">
        <Link
          href={localizePath("/", locale)}
          className="hover:text-[var(--accent)]"
        >
          Home
        </Link>
        <span className="mx-2 text-[var(--text-muted)]">/</span>
        <Link
          href={localizePath("/game-top-up", locale)}
          className="hover:text-[var(--accent)]"
        >
          Shop
        </Link>
        <span className="mx-2 text-[var(--text-muted)]">/</span>
        <span className="text-[var(--navy)]">{product.name}</span>
      </nav>

      <ProductPurchaseSection
        productName={product.name}
        productSlug={product.slug}
        productImageUrl={product.imageUrl}
        useCoinArt={Boolean(product.shopTag?.useCoinArt)}
        productShopTag={product.shopTag}
        categoryLabel={`${product.category?.name ?? "Top-Up"} · Bangladesh`}
        shortDescription={product.shortDescription}
        platforms={platforms}
        variants={availableVariants}
        initialPlatform={query.platform}
        initialVariantId={query.variant}
        badgeText={eta ? eta : "Fast top-up after payment verify"}
        footer={
          <>
            {(delivery || eta) && (
              <div className="flex flex-col gap-2.5 sm:flex-row sm:gap-4">
                {delivery ? (
                  <div className="flex min-w-0 flex-1 items-start gap-2.5 rounded-[16px] border border-[var(--border)] bg-white px-3.5 py-3 shadow-[var(--shadow-soft)]">
                    <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                        Delivery
                      </p>
                      <p className="mt-0.5 text-[13px] leading-snug text-[var(--text-primary)]">
                        {delivery}
                      </p>
                    </div>
                  </div>
                ) : null}
                {eta ? (
                  <div className="flex min-w-0 flex-1 items-start gap-2.5 rounded-[16px] border border-[var(--border)] bg-white px-3.5 py-3 shadow-[var(--shadow-soft)]">
                    <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                        Estimated time
                      </p>
                      <p className="mt-0.5 text-[13px] leading-snug text-[var(--text-primary)]">
                        {eta}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {product.description ? (
              <div className="space-y-3 rounded-[16px] border border-[var(--border)] bg-white p-4 text-sm leading-relaxed text-[var(--text-secondary)] shadow-[var(--shadow-soft)] sm:p-5">
                {product.description.split("\n\n").map((paragraph, index) => (
                  <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>
                ))}
              </div>
            ) : null}
          </>
        }
      />
    </div>
  );
}
