import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatBdt } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Flash, PageHeader, Table, tdClass, thClass } from "@/components/admin/admin-ui";

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; saved?: string; error?: string }>;
}) {
  const { q, saved, error } = await searchParams;
  const query = q?.trim();

  const where: Prisma.UserWhereInput = {
    role: "CUSTOMER",
    ...(query
      ? {
          OR: [
            { email: { contains: query } },
            { name: { contains: query } },
            { phone: { contains: query } },
          ],
        }
      : {}),
  };

  const [customers, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  const spend = await prisma.order.groupBy({
    by: ["userId"],
    where: {
      userId: { in: customers.map((c) => c.id) },
      status: { in: ["PAID", "PROCESSING", "COMPLETED"] },
    },
    _sum: { totalBdt: true },
  });
  const spendByUser = new Map(spend.map((s) => [s.userId, s._sum.totalBdt ?? 0]));

  return (
    <div>
      <PageHeader
        title="Customers"
        description={`${total} customer${total === 1 ? "" : "s"}${total > 100 ? " (showing latest 100)" : ""}`}
      />
      <Flash saved={saved} error={error} />

      <form className="mb-5 flex gap-3" method="get">
        <Input name="q" defaultValue={query} placeholder="Search name, email or phone" className="max-w-sm" />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      <Table>
        <thead>
          <tr>
            <th className={thClass}>Customer</th>
            <th className={thClass}>Phone</th>
            <th className={thClass}>Orders</th>
            <th className={thClass}>Total spent</th>
            <th className={thClass}>Status</th>
            <th className={thClass}>Joined</th>
          </tr>
        </thead>
        <tbody>
          {customers.length === 0 ? (
            <tr>
              <td colSpan={6} className={`${tdClass} text-[var(--text-secondary)]`}>
                No customers found.
              </td>
            </tr>
          ) : (
            customers.map((customer) => (
              <tr key={customer.id} className="hover:bg-white/[0.02]">
                <td className={tdClass}>
                  <div className="font-medium">{customer.name ?? "—"}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{customer.email}</div>
                </td>
                <td className={tdClass}>{customer.phone ?? "—"}</td>
                <td className={tdClass}>{customer._count.orders}</td>
                <td className={tdClass}>{formatBdt(spendByUser.get(customer.id) ?? 0)}</td>
                <td className={tdClass}>
                  <Badge>{customer.isActive ? "Active" : "Disabled"}</Badge>
                </td>
                <td className={`${tdClass} text-[var(--text-secondary)]`}>
                  {customer.createdAt.toLocaleDateString("en-GB", { dateStyle: "medium" })}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </Table>
    </div>
  );
}
