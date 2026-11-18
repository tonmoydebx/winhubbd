import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { LOCALES } from "@/lib/i18n/config";
import { localizePath } from "@/lib/i18n/path";
import { EFOOTBALL_BUY_PATH, EFOOTBALL_PRICE_PATH } from "@/lib/shop/routes";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

type SitemapEntity = { slug: string; updatedAt: Date };

async function loadDynamicEntries(): Promise<{
  products: SitemapEntity[];
  posts: SitemapEntity[];
}> {
  try {
    const [products, posts] = await Promise.all([
      prisma.product.findMany({
        where: { status: "ACTIVE" },
        select: { slug: true, updatedAt: true },
      }),
      prisma.blogPost.findMany({
        where: { status: "PUBLISHED" },
        select: { slug: true, updatedAt: true },
      }),
    ]);
    return { products, posts };
  } catch {
    // Build/deploy images often have no reachable DB — keep static routes only.
    return { products: [], posts: [] };
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, posts } = await loadDynamicEntries();

  const staticRoutes = [
    "",
    "/game-top-up",
    "/digital-services",
    "/offers",
    "/blog",
    "/support",
    "/about",
    EFOOTBALL_BUY_PATH,
    EFOOTBALL_PRICE_PATH,
    "/policies/terms",
    "/policies/privacy",
    "/policies/refund",
    "/policies/delivery",
    "/track-order",
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const path of staticRoutes) {
    const bare = path || "/";
    const languages: Record<string, string> = {};
    for (const locale of LOCALES) {
      languages[locale] = siteUrl(localizePath(bare, locale));
    }
    languages["x-default"] = languages.en;

    for (const locale of LOCALES) {
      entries.push({
        url: siteUrl(localizePath(bare, locale)),
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: bare.startsWith("/efootball") ? 0.9 : 0.7,
        alternates: { languages },
      });
    }
  }

  for (const product of products) {
    const bare = `/${product.slug}`;
    const languages: Record<string, string> = {};
    for (const locale of LOCALES) {
      languages[locale] = siteUrl(localizePath(bare, locale));
    }
    languages["x-default"] = languages.en;

    for (const locale of LOCALES) {
      entries.push({
        url: siteUrl(localizePath(bare, locale)),
        lastModified: product.updatedAt,
        changeFrequency: "daily",
        priority: 0.8,
        alternates: { languages },
      });
    }
  }

  for (const post of posts) {
    const bare = `/blog/${post.slug}`;
    const languages: Record<string, string> = {};
    for (const locale of LOCALES) {
      languages[locale] = siteUrl(localizePath(bare, locale));
    }
    languages["x-default"] = languages.en;

    for (const locale of LOCALES) {
      entries.push({
        url: siteUrl(localizePath(bare, locale)),
        lastModified: post.updatedAt,
        changeFrequency: "monthly",
        priority: 0.6,
        alternates: { languages },
      });
    }
  }

  return entries;
}
