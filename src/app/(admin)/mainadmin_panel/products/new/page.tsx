import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { assertStrictAdminPage } from "@/lib/admin";
import { Card, Flash, PageHeader } from "@/components/admin/admin-ui";
import { ProductForm } from "@/components/admin/product-form";
import { createProduct } from "@/lib/admin/actions";

export default async function AdminNewProductPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await assertStrictAdminPage();
  const { saved, error } = await searchParams;

  const [categories, tags] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
    prisma.shopTag.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
      select: { id: true, key: true, label: true },
    }),
  ]);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <Link
        href="/mainadmin_panel/products"
        className="text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)]"
      >
        ← Back to products
      </Link>
      <PageHeader
        title="New product"
        description="Add the product first. You’ll add packages on the next screen."
      />
      <Flash saved={saved} error={error} />
      <Card title="Product details" className="p-4 sm:p-5">
        <ProductForm
          action={createProduct}
          categories={categories}
          tags={tags}
          returnTo="/mainadmin_panel/products/new"
          submitLabel="Create & add packages"
        />
      </Card>
    </div>
  );
}
