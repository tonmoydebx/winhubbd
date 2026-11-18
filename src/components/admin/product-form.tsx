import type { Category, Product } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox, Field, selectClass } from "@/components/admin/admin-ui";
import type { ShopTagOption } from "@/lib/shop/shop-tags";
import { cn } from "@/lib/utils";

export function ProductForm({
  action,
  categories,
  tags,
  product,
  returnTo,
  submitLabel,
  compact = false,
}: {
  action: (formData: FormData) => void | Promise<void>;
  categories: Pick<Category, "id" | "name">[];
  tags: ShopTagOption[];
  product?: Product;
  returnTo: string;
  submitLabel: string;
  compact?: boolean;
}) {
  return (
    <form action={action} className={cn(compact ? "space-y-3" : "space-y-4")}>
      {product ? <input type="hidden" name="id" value={product.id} /> : null}
      <input type="hidden" name="returnTo" value={returnTo} />
      {product?.slug ? (
        <input type="hidden" name="slug" value={product.slug} />
      ) : null}

      <div
        className={cn(
          "grid gap-2.5",
          compact ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2",
        )}
      >
        <Field
          label="Product name"
          htmlFor="name"
          className={compact ? "sm:col-span-2 lg:col-span-2" : "sm:col-span-2"}
        >
          <Input
            id="name"
            name="name"
            required
            minLength={2}
            placeholder="e.g. eFootball"
            defaultValue={product?.name}
            className="h-9"
          />
        </Field>

        <Field label="Default tag" htmlFor="shopTagId">
          <select
            id="shopTagId"
            name="shopTagId"
            className={`${selectClass} h-9`}
            defaultValue={product?.shopTagId ?? ""}
          >
            <option value="">Auto</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Status" htmlFor="status">
          <select
            id="status"
            name="status"
            className={`${selectClass} h-9`}
            defaultValue={product?.status ?? "ACTIVE"}
          >
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </Field>

        <Field label="Category" htmlFor="categoryId">
          <select
            id="categoryId"
            name="categoryId"
            className={`${selectClass} h-9`}
            defaultValue={product?.categoryId ?? ""}
          >
            <option value="">None</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Delivery" htmlFor="estimatedDelivery">
          <Input
            id="estimatedDelivery"
            name="estimatedDelivery"
            maxLength={200}
            placeholder="10–30 mins"
            defaultValue={product?.estimatedDelivery ?? ""}
            className="h-9"
          />
        </Field>

        <Field
          label="Short description"
          htmlFor="shortDescription"
          className={compact ? "sm:col-span-2 lg:col-span-2" : "sm:col-span-2"}
        >
          <Input
            id="shortDescription"
            name="shortDescription"
            maxLength={280}
            placeholder="Shown on product cards"
            defaultValue={product?.shortDescription ?? ""}
            className="h-9"
          />
        </Field>
      </div>

      <div
        className={cn(
          "flex gap-2.5 rounded-[10px] border border-[var(--border)] bg-[var(--bg-primary)]/45 p-2.5",
          compact ? "items-center" : "items-start",
        )}
      >
        <div
          className={cn(
            "relative shrink-0 overflow-hidden rounded-[8px] border border-[var(--border)] bg-white",
            compact ? "h-12 w-12" : "h-20 w-16",
          )}
        >
          {product?.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.imageUrl}
              alt={product.name}
              className="absolute inset-0 h-full w-full object-contain p-1"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[10px] text-[var(--text-muted)]">
              Img
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          {!compact ? (
            <Field label="Product image" htmlFor="image">
              <Input
                id="image"
                name="image"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="h-9 text-[12px]"
              />
            </Field>
          ) : (
            <Input
              id="image"
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="h-9 text-[12px]"
            />
          )}
          <Input
            id="imageUrl"
            name="imageUrl"
            placeholder="Or image URL"
            defaultValue={product?.imageUrl ?? ""}
            className="h-9 text-[12px]"
          />
          {product?.imageUrl ? (
            <Checkbox name="clearImage" value="1" label="Remove image" />
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          <Checkbox
            name="isFeatured"
            label={compact ? "Homepage" : "Show in Choose a game (homepage)"}
            defaultChecked={product ? product.isFeatured : true}
          />
          <Checkbox
            name="isBestSeller"
            label="Best seller"
            defaultChecked={product?.isBestSeller}
          />
        </div>
        <Button type="submit" size="sm" className="w-full sm:w-auto">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
