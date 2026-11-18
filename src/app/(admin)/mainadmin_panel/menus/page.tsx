import type { NavItem } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertStrictAdminPage } from "@/lib/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  Checkbox,
  Field,
  Flash,
  PageHeader,
  selectClass,
} from "@/components/admin/admin-ui";
import { deleteNavItem, upsertNavItem } from "@/lib/admin/actions";

type NavWithChildren = NavItem & { children: NavItem[] };

function NavForm({
  item,
  parents,
  defaultParentId,
}: {
  item?: NavItem;
  parents: Pick<NavItem, "id" | "label">[];
  defaultParentId?: string;
}) {
  const key = item?.id ?? `new-${defaultParentId ?? "top"}`;
  const isChild = Boolean(item?.parentId || defaultParentId);

  return (
    <form action={upsertNavItem} className="space-y-3">
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <input type="hidden" name="returnTo" value="/mainadmin_panel/menus" />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Label" htmlFor={`label-${key}`}>
          <Input
            id={`label-${key}`}
            name="label"
            required
            maxLength={60}
            placeholder={isChild ? "eFootball Coins" : "Shop"}
            defaultValue={item?.label}
          />
        </Field>
        <Field label="Link" htmlFor={`href-${key}`}>
          <Input
            id={`href-${key}`}
            name="href"
            required
            maxLength={200}
            placeholder="/game-top-up"
            defaultValue={item?.href}
          />
        </Field>
        <Field label="Badge (optional)" htmlFor={`badge-${key}`}>
          <Input
            id={`badge-${key}`}
            name="badge"
            maxLength={20}
            placeholder="Sale"
            defaultValue={item?.badge ?? ""}
          />
        </Field>
        <Field label="Sort order" htmlFor={`sort-${key}`}>
          <Input
            id={`sort-${key}`}
            name="sortOrder"
            type="number"
            defaultValue={item?.sortOrder ?? 0}
          />
        </Field>
        <Field
          label="Parent menu"
          htmlFor={`parent-${key}`}
          className="sm:col-span-2"
          hint="Leave as Top level for a main menu item"
        >
          <select
            id={`parent-${key}`}
            name="parentId"
            className={selectClass}
            defaultValue={item?.parentId ?? defaultParentId ?? ""}
          >
            <option value="">Top level</option>
            {parents
              .filter((parent) => parent.id !== item?.id)
              .map((parent) => (
                <option key={parent.id} value={parent.id}>
                  {parent.label}
                </option>
              ))}
          </select>
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Checkbox
          name="isActive"
          label="Show on website"
          defaultChecked={item ? item.isActive : true}
        />
        <Button type="submit" size="sm" variant={item ? "secondary" : "default"}>
          {item ? "Save" : isChild ? "Add submenu" : "Add menu"}
        </Button>
      </div>
    </form>
  );
}

export default async function AdminMenusPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await assertStrictAdminPage();
  const { saved, error } = await searchParams;

  const items = (await prisma.navItem.findMany({
    where: { parentId: null },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      children: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
    },
  })) as NavWithChildren[];

  const parents = items.map((item) => ({ id: item.id, label: item.label }));

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      <PageHeader
        title="Menus"
        description="Create main menu links and optional submenus for the storefront header."
      />
      <Flash saved={saved} error={error} />

      <Card title="Add menu item" className="p-4 sm:p-5">
        <NavForm parents={parents} />
      </Card>

      <div className="space-y-4">
        {items.map((item) => (
          <Card
            key={item.id}
            title={`${item.label}${item.isActive ? "" : " (hidden)"}`}
            className="p-4 sm:p-5"
            action={
              <form action={deleteNavItem}>
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="returnTo" value="/mainadmin_panel/menus" />
                <Button type="submit" size="sm" variant="danger">
                  Delete
                </Button>
              </form>
            }
          >
            <NavForm item={item} parents={parents} />

            <div className="mt-5 space-y-3 border-t border-[var(--border)] pt-4">
              <p className="text-[13px] font-semibold text-[var(--navy)]">
                Submenus ({item.children.length})
              </p>
              {item.children.map((child) => (
                <div
                  key={child.id}
                  className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-primary)]/50 p-3"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[var(--navy)]">
                      {child.label}
                      {!child.isActive ? (
                        <span className="ml-2 text-xs font-medium text-[var(--text-muted)]">
                          hidden
                        </span>
                      ) : null}
                    </p>
                    <form action={deleteNavItem}>
                      <input type="hidden" name="id" value={child.id} />
                      <input
                        type="hidden"
                        name="returnTo"
                        value="/mainadmin_panel/menus"
                      />
                      <Button type="submit" size="sm" variant="danger">
                        Delete
                      </Button>
                    </form>
                  </div>
                  <NavForm item={child} parents={parents} />
                </div>
              ))}
              <div className="rounded-[10px] border border-dashed border-[var(--border)] p-3">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  Add submenu under {item.label}
                </p>
                <NavForm parents={parents} defaultParentId={item.id} />
              </div>
            </div>
          </Card>
        ))}

        {items.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">
            No menu items yet. Add your first top-level link above.
          </p>
        ) : null}
      </div>
    </div>
  );
}
