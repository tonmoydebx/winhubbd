import { prisma } from "@/lib/prisma";
import { assertStrictAdminPage } from "@/lib/admin";
import { Flash, PageHeader } from "@/components/admin/admin-ui";
import { ShopTagsManager } from "@/components/admin/shop-tags-manager";

export default async function AdminShopTagsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await assertStrictAdminPage();
  const { saved, error } = await searchParams;

  const tags = await prisma.shopTag.findMany({
    orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
    include: { _count: { select: { products: true } } },
  });

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      <PageHeader
        title="Shop tags"
        description="Create tags, drag the list to control storefront filter order, and select a tag to edit."
      />
      <Flash saved={saved} error={error} />
      <ShopTagsManager
        initialTags={tags.map((tag) => ({
          id: tag.id,
          key: tag.key,
          label: tag.label,
          sortOrder: tag.sortOrder,
          isActive: tag.isActive,
          useCoinArt: tag.useCoinArt,
          productCount: tag._count.products,
        }))}
      />
    </div>
  );
}
