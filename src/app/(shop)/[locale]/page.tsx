import {
  BadgeCheck,
  CreditCard,
  Headphones,
  PackageSearch,
  ShieldCheck,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { HomeHero } from "@/components/shop/home-hero";
import { TopupGameGrid } from "@/components/shop/topup-game-grid";
import { SITE_NAME } from "@/lib/constants";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

const reasonIcons = [
  PackageSearch,
  ShieldCheck,
  CreditCard,
  BadgeCheck,
  Headphones,
] as const;

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const dict = getDictionary(localeParam);

  const [faqs, products] = await Promise.all([
    prisma.faq.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      take: 6,
    }),
    prisma.product.findMany({
      where: { status: "ACTIVE", isFeatured: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      take: 24,
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        imageUrl: true,
        shopTag: { select: { useCoinArt: true } },
        variants: {
          where: { isAvailable: true },
          orderBy: { priceBdt: "asc" },
          take: 1,
          select: { priceBdt: true },
        },
      },
    }),
  ]);

  // Fallback: if nothing is marked for the grid yet, show all active products.
  const gridProducts =
    products.length > 0
      ? products
      : await prisma.product.findMany({
          where: { status: "ACTIVE" },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          take: 24,
          select: {
            id: true,
            name: true,
            slug: true,
            shortDescription: true,
            imageUrl: true,
            shopTag: { select: { useCoinArt: true } },
            variants: {
              where: { isAvailable: true },
              orderBy: { priceBdt: "asc" },
              take: 1,
              select: { priceBdt: true },
            },
          },
        });

  const reasons = dict.home.reasons.map((reason, index) => ({
    ...reason,
    icon: reasonIcons[index] ?? PackageSearch,
  }));

  const topupCards = gridProducts.map((product) => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    shortDescription: product.shortDescription,
    imageUrl: product.imageUrl,
    useCoinArt: Boolean(product.shopTag?.useCoinArt),
    minPriceBdt: product.variants[0]?.priceBdt ?? null,
  }));

  return (
    <>
      <HomeHero />

      <TopupGameGrid products={topupCards} locale={localeParam} />

      <section className="container-shell py-10 sm:py-12">
        <h2 className="section-title">{dict.home.howTitle}</h2>
        <p className="section-copy">{dict.home.howCopy}</p>
        <ol className="mt-6 grid grid-cols-2 gap-4 sm:mt-8 lg:grid-cols-4">
          {dict.home.steps.map((step, index) => (
            <li
              key={step}
              className="rounded-[14px] border border-[var(--border)] bg-white p-4 shadow-[var(--shadow-soft)]"
            >
              <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-[var(--accent)] px-2 text-[12px] font-bold text-white">
                {index + 1}
              </span>
              <p className="mt-3 text-[14px] font-semibold tracking-tight text-[var(--navy)]">
                {step}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-[var(--border)] bg-white py-10 sm:py-12">
        <div className="container-shell">
          <h2 className="section-title">
            {dict.home.whyTitle.includes(SITE_NAME)
              ? dict.home.whyTitle
              : dict.home.whyTitle.replace("WinHub BD", SITE_NAME)}
          </h2>
          <p className="section-copy">{dict.home.whyCopy}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reasons.map((reason) => (
              <div
                key={reason.title}
                className="rounded-[14px] border border-[var(--border)] bg-[var(--bg-primary)] p-4"
              >
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] bg-[var(--accent-soft)]">
                  <reason.icon className="h-4 w-4 text-[var(--accent)]" />
                </div>
                <h3 className="mt-3 text-[15px] font-semibold text-[var(--navy)]">
                  {reason.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {reason.copy}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-shell py-10 sm:py-12">
        <h2 className="section-title">{dict.home.faqTitle}</h2>
        <div className="mt-5 space-y-2">
          {faqs.map((faq) => (
            <details
              key={faq.id}
              className="rounded-[12px] border border-[var(--border)] bg-white px-4 py-3.5 open:border-[var(--accent)]/40"
            >
              <summary className="cursor-pointer text-[14px] font-semibold text-[var(--navy)]">
                {faq.question}
              </summary>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
