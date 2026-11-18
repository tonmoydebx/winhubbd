"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, Checkbox, Field } from "@/components/admin/admin-ui";
import {
  createShopTag,
  deleteShopTag,
  reorderShopTags,
  updateShopTag,
} from "@/lib/admin/actions";
import { cn } from "@/lib/utils";

export type ShopTagRow = {
  id: string;
  key: string;
  label: string;
  sortOrder: number;
  isActive: boolean;
  useCoinArt: boolean;
  productCount: number;
};

export function ShopTagsManager({ initialTags }: { initialTags: ShopTagRow[] }) {
  const [tags, setTags] = useState(initialTags);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialTags[0]?.id ?? null,
  );
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [reorderError, setReorderError] = useState<string | null>(null);
  const tagsRef = useRef(tags);

  useEffect(() => {
    tagsRef.current = tags;
  }, [tags]);

  useEffect(() => {
    setTags(initialTags);
  }, [initialTags]);

  const selected = useMemo(
    () => tags.find((tag) => tag.id === selectedId) ?? null,
    [tags, selectedId],
  );

  function moveTag(fromId: string, toId: string) {
    if (fromId === toId) return;
    setTags((current) => {
      const next = [...current];
      const fromIndex = next.findIndex((tag) => tag.id === fromId);
      const toIndex = next.findIndex((tag) => tag.id === toId);
      if (fromIndex < 0 || toIndex < 0) return current;
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      tagsRef.current = next;
      return next;
    });
  }

  function persistOrder(nextTags: ShopTagRow[]) {
    setReorderError(null);
    startTransition(async () => {
      const result = await reorderShopTags(nextTags.map((tag) => tag.id));
      if (!result.ok) {
        setReorderError(result.error ?? "Could not save order");
        setTags(initialTags);
      }
    });
  }

  return (
    <div className="space-y-5">
      <Card title="Create new tag" className="p-4 sm:p-5">
        <form action={createShopTag} className="space-y-3">
          <input type="hidden" name="returnTo" value="/mainadmin_panel/tags" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Display name" htmlFor="new-label">
              <Input
                id="new-label"
                name="label"
                required
                minLength={2}
                maxLength={40}
                placeholder="Player pack"
              />
            </Field>
            <Field
              label="Key"
              htmlFor="new-key"
              hint="Optional · auto from name"
            >
              <Input
                id="new-key"
                name="key"
                maxLength={40}
                placeholder="PLAYER"
              />
            </Field>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              <Checkbox name="isActive" label="Show on storefront" defaultChecked />
              <Checkbox name="useCoinArt" label="Animated coin art" />
            </div>
            <Button type="submit" size="sm">
              Create tag
            </Button>
          </div>
        </form>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">
        <Card
          title="Tag list"
          className="p-4 sm:p-5"
          action={
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Drag to set shop order
            </span>
          }
        >
          {reorderError ? (
            <p className="mb-3 text-[12px] text-[var(--danger)]">{reorderError}</p>
          ) : null}

          {tags.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              No tags yet. Create one above.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-[10px] border border-[var(--border)]">
              {tags.map((tag, index) => {
                const active = tag.id === selectedId;
                return (
                  <li
                    key={tag.id}
                    draggable
                    onDragStart={() => {
                      setDragId(tag.id);
                      setOverId(tag.id);
                    }}
                    onDragOver={(event) => {
                      event.preventDefault();
                      if (!dragId || dragId === tag.id) return;
                      setOverId(tag.id);
                      moveTag(dragId, tag.id);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverId(null);
                      persistOrder(tagsRef.current);
                    }}
                    onClick={() => setSelectedId(tag.id)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 bg-white px-2.5 py-2.5 transition-colors",
                      active && "bg-[var(--accent-soft)]",
                      overId === tag.id && dragId && dragId !== tag.id
                        ? "bg-[var(--bg-elevated)]"
                        : null,
                      pending ? "opacity-80" : null,
                    )}
                  >
                    <span
                      className="inline-flex h-8 w-7 shrink-0 cursor-grab items-center justify-center rounded-[6px] text-[var(--text-muted)] active:cursor-grabbing"
                      aria-hidden
                      title="Drag to reorder"
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                    <span className="w-5 shrink-0 text-[11px] font-bold text-[var(--text-muted)]">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-[var(--navy)]">
                        {tag.label}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        {tag.key}
                        {" · "}
                        {tag.productCount} product
                        {tag.productCount === 1 ? "" : "s"}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap justify-end gap-1">
                      {!tag.isActive ? (
                        <Badge className="text-[10px]">Hidden</Badge>
                      ) : null}
                      {tag.useCoinArt ? (
                        <Badge className="border-amber-200 bg-amber-50 text-[10px] text-amber-800">
                          Coin art
                        </Badge>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card
          title={selected ? `Edit · ${selected.label}` : "Edit tag"}
          className="p-4 sm:p-5"
        >
          {!selected ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Select a tag from the list to edit it.
            </p>
          ) : (
            <div className="space-y-4" key={selected.id}>
              <form action={updateShopTag} className="space-y-3">
                <input type="hidden" name="id" value={selected.id} />
                <input
                  type="hidden"
                  name="returnTo"
                  value="/mainadmin_panel/tags"
                />
                <Field label="Display name" htmlFor={`edit-label-${selected.id}`}>
                  <Input
                    id={`edit-label-${selected.id}`}
                    name="label"
                    required
                    minLength={2}
                    maxLength={40}
                    defaultValue={selected.label}
                  />
                </Field>
                <Field
                  label="Key"
                  htmlFor={`edit-key-${selected.id}`}
                  hint="Used in filters"
                >
                  <Input
                    id={`edit-key-${selected.id}`}
                    name="key"
                    maxLength={40}
                    defaultValue={selected.key}
                  />
                </Field>
                <div className="flex flex-col gap-2">
                  <Checkbox
                    name="isActive"
                    label="Show on storefront"
                    defaultChecked={selected.isActive}
                  />
                  <Checkbox
                    name="useCoinArt"
                    label="Use animated coin art"
                    defaultChecked={selected.useCoinArt}
                  />
                </div>
                <Button type="submit" size="sm" className="w-full">
                  Save changes
                </Button>
              </form>

              <form action={deleteShopTag} className="border-t border-[var(--border)] pt-3">
                <input type="hidden" name="id" value={selected.id} />
                <input
                  type="hidden"
                  name="returnTo"
                  value="/mainadmin_panel/tags"
                />
                <Button type="submit" size="sm" variant="danger" className="w-full">
                  Delete tag
                </Button>
                {selected.productCount > 0 ? (
                  <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                    {selected.productCount} linked product
                    {selected.productCount === 1 ? "" : "s"} will switch to Auto.
                  </p>
                ) : null}
              </form>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
