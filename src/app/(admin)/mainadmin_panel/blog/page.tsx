import { prisma } from "@/lib/prisma";
import { Flash, PageHeader } from "@/components/admin/admin-ui";
import { BlogPostsManager } from "@/components/admin/blog-posts-manager";

export default async function AdminBlogPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { saved, error } = await searchParams;
  const posts = await prisma.blogPost.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <PageHeader
        title="Blog"
        description="Create and delete posts, drag the list to control public blog order, and select a post to edit."
      />
      <Flash saved={saved} error={error} />
      <BlogPostsManager
        initialPosts={posts.map((post) => ({
          id: post.id,
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          content: post.content,
          coverImageUrl: post.coverImageUrl,
          status: post.status,
          seoTitle: post.seoTitle,
          seoDescription: post.seoDescription,
          sortOrder: post.sortOrder,
        }))}
      />
    </div>
  );
}
