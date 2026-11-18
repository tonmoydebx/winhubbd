import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { localeAlternates } from "@/lib/i18n/seo";
import { prisma } from "@/lib/prisma";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: localeParam, slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post || post.status !== "PUBLISHED") return {};
  const locale = isLocale(localeParam) ? localeParam : "en";
  return {
    title: post.seoTitle ?? post.title,
    description: post.seoDescription ?? post.excerpt ?? undefined,
    alternates: localeAlternates(`/blog/${post.slug}`, locale),
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post || post.status !== "PUBLISHED") notFound();

  return (
    <article className="container-shell max-w-3xl py-12">
      <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
        {post.title}
      </h1>
      {post.publishedAt && (
        <p className="mt-3 text-sm text-[var(--text-secondary)]">
          {post.publishedAt.toLocaleDateString("en-BD")}
        </p>
      )}
      <div className="mt-8 space-y-4 text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
        {post.content}
      </div>
    </article>
  );
}
