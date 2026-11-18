import type { ProductVariant } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox, Field, selectClass } from "@/components/admin/admin-ui";
import { PLATFORM_LABELS } from "@/lib/constants";
import { deleteVariant, updateVariant } from "@/lib/admin/actions";
import type { ShopTagOption } from "@/lib/shop/shop-tags";

export function PackageForm({
  productId,
  variant,
  productImageUrl,
  returnTo,
  tags,
}: {
  productId: string;
  variant?: ProductVariant & { shopTagId?: string | null };
  productImageUrl?: string | null;
  returnTo: string;
  tags: ShopTagOption[];
}) {
  const key = variant?.id ?? "new";
  const preview = variant?.imageUrl || productImageUrl;

  return (
    <div className="space-y-3">
      <form action={updateVariant} className="space-y-3">
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="returnTo" value={returnTo} />
        {variant ? (
          <input type="hidden" name="variantId" value={variant.id} />
        ) : null}
        <input type="hidden" name="stock" value={variant?.stock ?? ""} />
        <input type="hidden" name="sortOrder" value={variant?.sortOrder ?? 0} />

        <Field label="Name" htmlFor={`name-${key}`}>
          <Input
            id={`name-${key}`}
            name="name"
            required
            placeholder="130 Coins"
            defaultValue={variant?.name}
            className="h-10"
          />
        </Field>

        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Tag" htmlFor={`tag-${key}`} className="col-span-2">
            <select
              id={`tag-${key}`}
              name="shopTagId"
              className={`${selectClass} h-10`}
              defaultValue={variant?.shopTagId ?? ""}
            >
              <option value="">Auto</option>
              {tags.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Price ৳" htmlFor={`price-${key}`}>
            <Input
              id={`price-${key}`}
              name="priceBdt"
              type="number"
              min={1}
              required
              defaultValue={variant?.priceBdt}
              className="h-10"
            />
          </Field>
          <Field label="Coins" htmlFor={`coins-${key}`}>
            <Input
              id={`coins-${key}`}
              name="coinAmount"
              type="number"
              min={1}
              placeholder="Optional"
              defaultValue={variant?.coinAmount ?? ""}
              className="h-10"
            />
          </Field>
          <Field label="Old price" htmlFor={`compare-${key}`}>
            <Input
              id={`compare-${key}`}
              name="compareAtBdt"
              type="number"
              min={1}
              placeholder="—"
              defaultValue={variant?.compareAtBdt ?? ""}
              className="h-10"
            />
          </Field>
          <Field label="Platform" htmlFor={`platform-${key}`}>
            <select
              id={`platform-${key}`}
              name="platform"
              className={`${selectClass} h-10`}
              defaultValue={variant?.platform ?? "ALL"}
            >
              {Object.entries(PLATFORM_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="flex items-start gap-2.5 rounded-[10px] border border-[var(--border)] bg-[var(--bg-primary)]/50 p-2.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--border)] bg-white">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview}
                alt=""
                className="h-full w-full object-contain p-0.5"
              />
            ) : (
              <span className="text-[9px] text-[var(--text-muted)]">Img</span>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <Input
              id={`image-${key}`}
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="h-9 text-[12px]"
            />
            <Input
              id={`imageUrl-${key}`}
              name="imageUrl"
              placeholder="Or image URL"
              defaultValue={variant?.imageUrl ?? ""}
              className="h-9 text-[12px]"
            />
            {variant?.imageUrl ? (
              <Checkbox name="clearImage" value="1" label="Remove image" />
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Checkbox
            name="isAvailable"
            label="On sale"
            defaultChecked={variant ? variant.isAvailable : true}
          />
          <Button
            type="submit"
            size="sm"
            variant={variant ? "secondary" : "default"}
            className="min-w-[110px]"
          >
            {variant ? "Save" : "Add package"}
          </Button>
        </div>
      </form>

      {variant ? (
        <form action={deleteVariant}>
          <input type="hidden" name="productId" value={productId} />
          <input type="hidden" name="variantId" value={variant.id} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <Button type="submit" size="sm" variant="danger" className="w-full">
            Delete package
          </Button>
        </form>
      ) : null}
    </div>
  );
}
