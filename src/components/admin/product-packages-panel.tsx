"use client";

import { useMemo, useState, useTransition } from "react";
import type { ProductVariant } from "@prisma/client";
import { PackageForm } from "@/components/admin/package-form";
import { selectClass } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { cn, formatBdt, formatNumber } from "@/lib/utils";
import { deleteVariants, setVariantsShopTag } from "@/lib/admin/actions";
import type { ShopTagOption } from "@/lib/shop/shop-tags";

type VariantRow = ProductVariant & {
  shopTagId?: string | null;
  shopTag?: { id: string; key: string; label: string } | null;
};

export function ProductPackagesPanel({
  productId,
  productImageUrl,
  variants,
  returnTo,
  tags,
}: {
  productId: string;
  productImageUrl?: string | null;
  variants: VariantRow[];
  returnTo: string;
  tags: ShopTagOption[];
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkTagId, setBulkTagId] = useState("");
  const [pending, startTransition] = useTransition();

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const allSelected =
    variants.length > 0 && selected.length === variants.length;
  const someSelected = selected.length > 0 && !allSelected;
  const hasSelection = selected.length > 0;
  const canSetTag = hasSelection && bulkTagId !== "" && !pending;

  function toggleOne(id: string) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  }

  function toggleAll() {
    setSelected((current) =>
      current.length === variants.length ? [] : variants.map((v) => v.id),
    );
  }

  function removeSelected() {
    if (!hasSelection || pending) return;
    const count = selected.length;
    const ok = window.confirm(
      count === 1
        ? "Remove this package?"
        : `Remove ${count} selected packages?`,
    );
    if (!ok) return;

    const formData = new FormData();
    formData.set("productId", productId);
    formData.set("returnTo", returnTo);
    for (const id of selected) formData.append("variantIds", id);

    startTransition(async () => {
      await deleteVariants(formData);
      setSelected([]);
    });
  }

  function applyTagToSelected() {
    if (!canSetTag) return;

    const formData = new FormData();
    formData.set("productId", productId);
    formData.set("returnTo", returnTo);
    formData.set(
      "shopTagId",
      bulkTagId === "__clear__" ? "" : bulkTagId,
    );
    for (const id of selected) formData.append("variantIds", id);

    startTransition(async () => {
      await setVariantsShopTag(formData);
      setSelected([]);
      setBulkTagId("");
    });
  }

  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(260px,300px)] lg:items-start">
      <section className="rounded-[12px] border border-[var(--border)] bg-white p-3 shadow-[var(--shadow-soft)] sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-[14px] font-bold text-[var(--navy)]">
            Packages
            <span className="ml-1.5 text-[12px] font-semibold text-[var(--text-muted)]">
              {variants.length}
            </span>
          </h2>
        </div>

        {variants.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-[var(--border)] bg-[var(--bg-primary)]/40 px-4 py-6 text-center text-sm text-[var(--text-secondary)]">
            No packages yet. Add one on the right.
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex flex-col gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg-primary)]/45 p-2 sm:flex-row sm:items-center">
              <label className="inline-flex shrink-0 items-center gap-2 px-1 text-[12px] font-semibold text-[var(--navy)]">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someSelected;
                  }}
                  onChange={toggleAll}
                  className="h-4 w-4 rounded border-[var(--border)] accent-[var(--accent)]"
                />
                {hasSelection ? `${selected.length}` : "All"}
              </label>
              <select
                value={bulkTagId}
                onChange={(event) => setBulkTagId(event.target.value)}
                className={`${selectClass} h-9 min-w-0 flex-1`}
                disabled={!hasSelection || pending}
                aria-label="Tag for selected packages"
              >
                <option value="">
                  {hasSelection ? "Choose tag…" : "Select first"}
                </option>
                {tags.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.label}
                  </option>
                ))}
                <option value="__clear__">Clear tag</option>
              </select>
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  disabled={!canSetTag}
                  onClick={applyTagToSelected}
                >
                  {pending ? "…" : "Set tag"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  disabled={!hasSelection || pending}
                  onClick={removeSelected}
                >
                  Delete
                </Button>
              </div>
            </div>

            <ul className="max-h-[min(58vh,560px)] divide-y divide-[var(--border)] overflow-y-auto rounded-[10px] border border-[var(--border)]">
              {variants.map((variant) => {
                const open = editingId === variant.id;
                const checked = selectedSet.has(variant.id);
                const preview = variant.imageUrl || productImageUrl;
                return (
                  <li key={variant.id} className="bg-white">
                    <div
                      className={cn(
                        "flex items-center gap-2 px-2.5 py-2 sm:px-3",
                        open
                          ? "bg-[var(--accent-soft)]"
                          : checked
                            ? "bg-[var(--accent-soft)]/50"
                            : "hover:bg-[var(--bg-primary)]/60",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOne(variant.id)}
                        className="h-4 w-4 shrink-0 rounded border-[var(--border)] accent-[var(--accent)]"
                        aria-label={`Select ${variant.name}`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingId((current) =>
                            current === variant.id ? null : variant.id,
                          )
                        }
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-[7px] border border-[var(--border)] bg-[var(--bg-primary)]">
                          {preview ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={preview}
                              alt=""
                              className="absolute inset-0 h-full w-full object-contain p-0.5"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-[var(--navy)]">
                            {variant.name}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-[var(--text-muted)]">
                            {variant.shopTag?.label ? (
                              <span className="rounded bg-[var(--accent-soft)] px-1 py-0.5 font-semibold text-[var(--accent)]">
                                {variant.shopTag.label}
                              </span>
                            ) : null}
                            {variant.coinAmount != null ? (
                              <span>
                                {formatNumber(variant.coinAmount)} coins
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-[13px] font-bold text-[var(--navy)]">
                            {formatBdt(variant.priceBdt)}
                          </p>
                          <p
                            className={cn(
                              "text-[10px] font-semibold",
                              variant.isAvailable
                                ? "text-emerald-700"
                                : "text-red-600",
                            )}
                          >
                            {variant.isAvailable ? "On sale" : "Hidden"}
                          </p>
                        </div>
                      </button>
                    </div>

                    {open ? (
                      <div className="border-t border-[var(--border)] bg-[var(--bg-primary)]/35 px-3 py-3">
                        <PackageForm
                          productId={productId}
                          variant={variant}
                          productImageUrl={productImageUrl}
                          returnTo={returnTo}
                          tags={tags}
                        />
                        <div className="mt-2 flex justify-end">
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => setEditingId(null)}
                          >
                            Done
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      <aside className="lg:sticky lg:top-20">
        <section className="rounded-[12px] border border-[var(--border)] bg-white p-3 shadow-[var(--shadow-soft)] sm:p-4">
          <h2 className="mb-2 text-[14px] font-bold text-[var(--navy)]">
            Add package
          </h2>
          <PackageForm
            productId={productId}
            productImageUrl={productImageUrl}
            returnTo={returnTo}
            tags={tags}
          />
        </section>
      </aside>
    </div>
  );
}
