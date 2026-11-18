import type { Coupon } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertStrictAdminPage, dateInputValue } from "@/lib/admin";
import { formatBdt } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, Checkbox, Field, Flash, PageHeader, selectClass } from "@/components/admin/admin-ui";
import { upsertCoupon } from "@/lib/admin/actions";

function CouponForm({ coupon }: { coupon?: Coupon }) {
  const key = coupon?.id ?? "new";
  return (
    <form action={upsertCoupon} className="space-y-3">
      {coupon ? <input type="hidden" name="id" value={coupon.id} /> : null}
      <input type="hidden" name="returnTo" value="/mainadmin_panel/coupons" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Code" htmlFor={`code-${key}`}>
          <Input
            id={`code-${key}`}
            name="code"
            required
            className="uppercase"
            defaultValue={coupon?.code}
          />
        </Field>
        <Field label="Type" htmlFor={`type-${key}`}>
          <select
            id={`type-${key}`}
            name="discountType"
            className={selectClass}
            defaultValue={coupon?.discountType ?? "PERCENT"}
          >
            <option value="PERCENT">Percent (%)</option>
            <option value="FIXED">Fixed (BDT)</option>
          </select>
        </Field>
        <Field label="Value" htmlFor={`value-${key}`}>
          <Input
            id={`value-${key}`}
            name="discountValue"
            type="number"
            min={1}
            required
            defaultValue={coupon?.discountValue}
          />
        </Field>
        <Field label="Min order (BDT)" htmlFor={`min-${key}`}>
          <Input
            id={`min-${key}`}
            name="minOrderBdt"
            type="number"
            min={1}
            defaultValue={coupon?.minOrderBdt ?? ""}
          />
        </Field>
        <Field label="Max uses" htmlFor={`max-${key}`} hint="Blank = unlimited">
          <Input
            id={`max-${key}`}
            name="maxUses"
            type="number"
            min={1}
            defaultValue={coupon?.maxUses ?? ""}
          />
        </Field>
        <Field label="Starts" htmlFor={`start-${key}`}>
          <Input
            id={`start-${key}`}
            name="startsAt"
            type="date"
            defaultValue={dateInputValue(coupon?.startsAt)}
          />
        </Field>
        <Field label="Ends" htmlFor={`end-${key}`}>
          <Input
            id={`end-${key}`}
            name="endsAt"
            type="date"
            defaultValue={dateInputValue(coupon?.endsAt)}
          />
        </Field>
        <Field label="Description" htmlFor={`desc-${key}`}>
          <Input
            id={`desc-${key}`}
            name="description"
            maxLength={200}
            defaultValue={coupon?.description ?? ""}
          />
        </Field>
      </div>
      <div className="flex items-center justify-between">
        <Checkbox name="isActive" label="Active" defaultChecked={coupon ? coupon.isActive : true} />
        <Button type="submit" size="sm" variant={coupon ? "secondary" : "default"}>
          {coupon ? "Save coupon" : "Create coupon"}
        </Button>
      </div>
    </form>
  );
}

export default async function AdminCouponsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await assertStrictAdminPage();
  const { saved, error } = await searchParams;

  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
  const now = new Date();

  return (
    <div className="max-w-5xl">
      <PageHeader title="Coupons" description={`${coupons.length} coupon${coupons.length === 1 ? "" : "s"}`} />
      <Flash saved={saved} error={error} />

      <div className="space-y-6">
        <Card title="Create coupon">
          <CouponForm />
        </Card>

        <div className="space-y-3">
          {coupons.map((coupon) => {
            const expired = coupon.endsAt && coupon.endsAt < now;
            const exhausted = coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses;
            return (
              <details key={coupon.id} className="surface rounded-xl">
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold">{coupon.code}</span>
                    <span className="text-sm text-[var(--text-secondary)]">
                      {coupon.discountType === "PERCENT"
                        ? `${coupon.discountValue}% off`
                        : `${formatBdt(coupon.discountValue)} off`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-[var(--text-secondary)]">
                      Used {coupon.usedCount}
                      {coupon.maxUses ? `/${coupon.maxUses}` : ""}
                    </span>
                    {expired ? <Badge>Expired</Badge> : null}
                    {exhausted ? <Badge>Exhausted</Badge> : null}
                    <Badge>{coupon.isActive ? "Active" : "Inactive"}</Badge>
                  </div>
                </summary>
                <div className="border-t border-[var(--border)] p-4">
                  <CouponForm coupon={coupon} />
                </div>
              </details>
            );
          })}
          {coupons.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">No coupons yet.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
