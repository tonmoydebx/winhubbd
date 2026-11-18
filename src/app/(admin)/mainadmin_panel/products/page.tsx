import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { assertStrictAdminPage } from "@/lib/admin";
import { formatBdt } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  Checkbox,
  Field,
  Flash,
  PageHeader,
  StatusBadge,
} from "@/components/admin/admin-ui";
import { CategoryAssignSelect } from "@/components/admin/category-assign-select";
import { PackTagAssignSelect } from "@/components/admin/pack-tag-assign-select";
import { ConfirmSubmitButton } from "@/components/admin/confirm-submit-button";
import {
  createCategory,
  deleteCategory,
  deleteProduct,
  updateCategory,
} from "@/lib/admin/actions";
import { loadActiveShopTags } from "@/lib/shop/shop-tags";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    saved?: string;
    error?: string;
    category?: string;
  }>;
}) {
  await assertStrictAdminPage();
  const { saved, error, category: categoryFilter } = await searchParams;

  const [products, categories, tags] = await Promise.all([
    prisma.product.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      include: {
        category: { select: { id: true, name: true } },
        shopTag: { select: { id: true, key: true, label: true } },
        variants: { select: { priceBdt: true, isAvailable: true } },
      },
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { products: true } } },
    }),
    loadActiveShopTags(),
  ]);

  const uncategorizedCount = products.filter((p) => !p.categoryId).length;
  const activeFilter = categoryFilter ?? "all";

  const filteredProducts = products.filter((product) => {
    if (activeFilter === "all") return true;
    if (activeFilter === "uncategorized") return !product.categoryId;
    return product.categoryId === activeFilter;
  });

  const returnTo =
    activeFilter === "all"
      ? "/mainadmin_panel/products"
      : `/mainadmin_panel/products?category=${encodeURIComponent(activeFilter)}`;

  const filterTabs = [
    { id: "all", label: "All", count: products.length },
    { id: "uncategorized", label: "No category", count: uncategorizedCount },
    ...categories.map((c) => ({
      id: c.id,
      label: c.name,
      count: c._count.products,
    })),
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Products"
        description="Add games for the homepage Choose a game grid: New product → Active → tick Show in Choose a game → add packages."
        actions={
          <Link href="/mainadmin_panel/products/new">
            <Button size="sm">+ New game / product</Button>
          </Link>
        }
      />
      <Flash saved={saved} error={error} />

      <div className="flex flex-wrap gap-1.5">
        {filterTabs.map((tab) => {
          const href =
            tab.id === "all"
              ? "/mainadmin_panel/products"
              : `/mainadmin_panel/products?category=${encodeURIComponent(tab.id)}`;
          const active = activeFilter === tab.id;
          return (
            <Link
              key={tab.id}
              href={href}
              className={
                active
                  ? "inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-1.5 text-[12px] font-semibold text-[var(--accent)]"
                  : "inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-white px-3 py-1.5 text-[12px] font-semibold text-[var(--text-secondary)] hover:text-[var(--navy)]"
              }
            >
              {tab.label}
              <span className="rounded-md bg-black/5 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                {tab.count}
              </span>
            </Link>
          );
        })}
      </div>

      <Card
        title="Your catalog"
        className="p-4 sm:p-5"
        action={
          <span className="text-xs font-semibold text-[var(--text-muted)]">
            {filteredProducts.length} shown · click Edit to change
          </span>
        }
      >
        {filteredProducts.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[var(--border)] px-4 py-10 text-center text-sm text-[var(--text-secondary)]">
            {products.length === 0 ? (
              <>
                No products yet.{" "}
                <Link
                  href="/mainadmin_panel/products/new"
                  className="font-semibold text-[var(--accent)] hover:underline"
                >
                  Create your first product
                </Link>
              </>
            ) : (
              "No products in this filter."
            )}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => {
              const prices = product.variants.map((v) => v.priceBdt);
              const available = product.variants.filter((v) => v.isAvailable).length;
              return (
                <article
                  key={product.id}
                  className="flex flex-col rounded-[12px] border border-[var(--border)] bg-[var(--bg-primary)]/35 p-3.5 transition-colors hover:border-[var(--accent)]/35 hover:bg-white"
                >
                  <div className="flex gap-3">
                    <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-[8px] border border-[var(--border)] bg-white">
                      {product.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.imageUrl}
                          alt=""
                          className="absolute inset-0 h-full w-full object-contain p-0.5"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/mainadmin_panel/products/${product.id}`}
                        className="line-clamp-1 text-[14px] font-semibold text-[var(--navy)] hover:text-[var(--accent)]"
                      >
                        {product.name}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                        {available}/{product.variants.length} packages
                        {prices.length > 0
                          ? ` · ${formatBdt(Math.min(...prices))}`
                          : ""}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <StatusBadge status={product.status} />
                        {product.isFeatured ? (
                          <Badge className="border-orange-200 bg-orange-50 text-[10px] text-orange-700">
                            Choose a game
                          </Badge>
                        ) : null}
                        {product.shopTag ? (
                          <Badge className="text-[10px]">
                            {product.shopTag.label}
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-2">
                    <PackTagAssignSelect
                      productId={product.id}
                      shopTagId={product.shopTagId}
                      returnTo={returnTo}
                      tags={tags}
                    />
                    <CategoryAssignSelect
                      productId={product.id}
                      categoryId={product.categoryId}
                      returnTo={returnTo}
                      categories={categories.map((c) => ({
                        id: c.id,
                        name: c.name,
                        isActive: c.isActive,
                      }))}
                    />
                  </div>

                  <div className="mt-3 flex gap-2 border-t border-[var(--border)] pt-3">
                    <Link
                      href={`/mainadmin_panel/products/${product.id}`}
                      className="flex-1"
                    >
                      <Button size="sm" className="w-full">
                        Edit product
                      </Button>
                    </Link>
                    <form action={deleteProduct}>
                      <input type="hidden" name="id" value={product.id} />
                      <ConfirmSubmitButton
                        size="sm"
                        variant="danger"
                        confirmMessage={`Delete product "${product.name}"? Packages will be removed too.`}
                      >
                        Delete
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Card>

      <details className="group rounded-[14px] border border-[var(--border)] bg-white shadow-[var(--shadow-soft)]">
        <summary className="cursor-pointer list-none px-4 py-3.5 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[14px] font-bold text-[var(--navy)]">
                Categories
              </p>
              <p className="text-[12px] text-[var(--text-muted)]">
                Optional admin grouping · {categories.length} total
              </p>
            </div>
            <span className="text-[12px] font-semibold text-[var(--accent)] group-open:hidden">
              Show
            </span>
            <span className="hidden text-[12px] font-semibold text-[var(--accent)] group-open:inline">
              Hide
            </span>
          </div>
        </summary>
        <div className="grid gap-4 border-t border-[var(--border)] p-4 sm:grid-cols-2 sm:p-5">
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-primary)]/40 p-3.5">
            <p className="mb-3 text-[13px] font-semibold text-[var(--navy)]">
              Add category
            </p>
            <form action={createCategory} className="space-y-2.5">
              <input type="hidden" name="returnTo" value={returnTo} />
              <Field label="Name" htmlFor="category-name">
                <Input
                  id="category-name"
                  name="name"
                  required
                  placeholder="eFootball, Free Fire…"
                  className="h-10"
                />
              </Field>
              <Field label="Slug (optional)" htmlFor="category-slug">
                <Input
                  id="category-slug"
                  name="slug"
                  placeholder="efootball"
                  className="h-10"
                />
              </Field>
              <Button type="submit" size="sm">
                Create
              </Button>
            </form>
          </div>

          <div className="space-y-2.5">
            {categories.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">
                No categories yet.
              </p>
            ) : (
              categories.map((category) => (
                <div
                  key={category.id}
                  className="rounded-[12px] border border-[var(--border)] p-3"
                >
                  <form action={updateCategory} className="space-y-2">
                    <input type="hidden" name="id" value={category.id} />
                    <input type="hidden" name="returnTo" value={returnTo} />
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        name="name"
                        required
                        defaultValue={category.name}
                        className="h-9"
                      />
                      <Input
                        name="slug"
                        required
                        defaultValue={category.slug}
                        className="h-9"
                      />
                    </div>
                    <input type="hidden" name="sortOrder" value={category.sortOrder} />
                    <input
                      type="hidden"
                      name="description"
                      value={category.description ?? ""}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <Checkbox
                        name="isActive"
                        value="1"
                        label="Active"
                        defaultChecked={category.isActive}
                      />
                      <div className="flex gap-2">
                        <Button type="submit" size="sm" variant="secondary">
                          Save
                        </Button>
                      </div>
                    </div>
                  </form>
                  <form action={deleteCategory} className="mt-2">
                    <input type="hidden" name="id" value={category.id} />
                    <input type="hidden" name="returnTo" value={returnTo} />
                    <Button type="submit" size="sm" variant="danger">
                      Delete · {category._count.products} products
                    </Button>
                  </form>
                </div>
              ))
            )}
          </div>
        </div>
      </details>
    </div>
  );
}
