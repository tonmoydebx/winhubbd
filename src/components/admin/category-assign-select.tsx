"use client";

import { useTransition } from "react";
import { assignProductCategory } from "@/lib/admin/actions";

type CategoryOption = {
  id: string;
  name: string;
  isActive: boolean;
};

export function CategoryAssignSelect({
  productId,
  categoryId,
  categories,
  returnTo,
}: {
  productId: string;
  categoryId?: string | null;
  categories: CategoryOption[];
  returnTo: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <form action={assignProductCategory} className="min-w-[160px]">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <select
        name="categoryId"
        defaultValue={categoryId ?? ""}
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
        <option value="">Uncategorized</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
            {!c.isActive ? " (inactive)" : ""}
          </option>
        ))}
      </select>
    </form>
  );
}
