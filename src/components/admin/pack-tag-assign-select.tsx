"use client";

import { useTransition } from "react";
import { assignProductPackTag } from "@/lib/admin/actions";
import type { ShopTagOption } from "@/lib/shop/shop-tags";

export function PackTagAssignSelect({
  productId,
  shopTagId,
  returnTo,
  tags,
}: {
  productId: string;
  shopTagId?: string | null;
  returnTo: string;
  tags: ShopTagOption[];
}) {
  const [pending, startTransition] = useTransition();

  return (
    <form action={assignProductPackTag} className="min-w-[140px]">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <select
        name="shopTagId"
        defaultValue={shopTagId ?? ""}
        disabled={pending}
        className="h-9 w-full rounded-[8px] border border-[var(--border)] bg-white px-2 text-[12px] font-medium text-[var(--navy)] disabled:opacity-60"
        onChange={(event) => {
          const form = event.currentTarget.form;
          if (!form) return;
          startTransition(() => {
            form.requestSubmit();
          });
        }}
      >
        <option value="">Auto</option>
        {tags.map((tag) => (
          <option key={tag.id} value={tag.id}>
            {tag.label}
          </option>
        ))}
      </select>
    </form>
  );
}
