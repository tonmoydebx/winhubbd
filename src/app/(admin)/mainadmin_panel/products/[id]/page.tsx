import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { assertStrictAdminPage } from "@/lib/admin";
import { Badge } from "@/components/ui/badge";
import { Flash, StatusBadge } from "@/components/admin/admin-ui";
import { ConfirmSubmitButton } from "@/components/admin/confirm-submit-button";
import { ProductForm } from "@/components/admin/product-form";
import { ProductPackagesPanel } from "@/components/admin/product-packages-panel";
import { deleteProduct, updateProduct } from "@/lib/admin/actions";

export default async function AdminEditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await assertStrictAdminPage();
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);

  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      variants: {
        orderBy: [{ sortOrder: "asc" }, { priceBdt: "asc" }],
        include: {
          shopTag: { select: { id: true, key: true, label: true } },
        },
      },
      category: { select: { id: true, name: true } },
      shopTag: { select: { id: true, key: true, label: true } },
    },
  });

  if (!product) notFound();

  const [categories, tags] = await Promise.all([
    prisma.category.findMany({
      where: {
        OR: [
          { isActive: true },
          ...(product.categoryId ? [{ id: product.categoryId }] : []),
        ],
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
    prisma.shopTag.findMany({
      where: {
        OR: [
          { isActive: true },
          ...(product.shopTagId ? [{ id: product.shopTagId }] : []),
        ],
      },
      orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
      select: { id: true, key: true, label: true },
    }),
  ]);

  const returnTo = `/mainadmin_panel/products/${product.id}`;
  const openSettings = Boolean(error);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Link
            href="/mainadmin_panel/products"
            className="text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)]"
          >
            ← Products
          </Link>
          <span className="text-[var(--border-strong)]">/</span>
          <h1 className="truncate font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--navy)]">
            {product.name}
          </h1>
          <StatusBadge status={product.status} />
          {product.shopTag ? <Badge>{product.shopTag.label}</Badge> : null}
        </div>
        <form action={deleteProduct}>
          <input type="hidden" name="id" value={product.id} />
          <ConfirmSubmitButton
            variant="danger"
            size="sm"
            confirmMessage={`Delete product "${product.name}" and all its packages?`}
          >
            Delete
          </ConfirmSubmitButton>
        </form>
      </div>

      <Flash saved={saved} error={error} />

      <details
        open={openSettings}
        className="group rounded-[12px] border border-[var(--border)] bg-white shadow-[var(--shadow-soft)]"
      >
        <summary className="cursor-pointer list-none px-4 py-3 sm:px-5 [&::-webkit-details-marker]:hidden">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[14px] font-bold text-[var(--navy)]">
                Product settings
              </p>
              <p className="text-[12px] text-[var(--text-muted)]">
                Name, image, homepage, default tag
              </p>
            </div>
            <span className="text-[12px] font-semibold text-[var(--accent)] group-open:hidden">
              Edit
            </span>
            <span className="hidden text-[12px] font-semibold text-[var(--text-muted)] group-open:inline">
              Hide
            </span>
          </div>
        </summary>
        <div className="border-t border-[var(--border)] px-4 py-3 sm:px-5 sm:py-4">
          <ProductForm
            action={updateProduct}
            categories={categories}
            tags={tags}
            product={product}
            returnTo={returnTo}
            submitLabel="Save product"
            compact
          />
        </div>
      </details>

      <ProductPackagesPanel
        productId={product.id}
        productImageUrl={product.imageUrl}
        variants={product.variants}
        returnTo={returnTo}
        tags={tags}
      />
    </div>
  );
}
