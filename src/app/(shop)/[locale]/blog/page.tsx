import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { localizePath } from "@/lib/i18n/path";
import { localeAlternates } from "@/lib/i18n/seo";
import { prisma } from "@/lib/prisma";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) return { title: "Blog" };
  return {
    title: "Blog",
    description:
      "Guides for buying eFootball Coins and gaming top-ups in Bangladesh.",
    alternates: localeAlternates("/blog", localeParam),
  };
}

export default async function BlogPage({ params }: PageProps) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const locale = localeParam;

  const posts = await prisma.blogPost.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ sortOrder: "asc" }, { publishedAt: "desc" }],
  });

  return (
    <div className="container-shell py-12">
      <h1 className="text-3xl font-bold">Blog</h1>
      <div className="mt-8 space-y-4">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={localizePath(`/blog/${post.slug}`, locale)}
            className="surface block p-5 hover:border-[var(--accent)]"
          >
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              {post.title}
            </h2>
            {post.excerpt && (
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {post.excerpt}
              </p>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
