import Link from "next/link";
import type { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { cn, formatBdt, formatWhen } from "@/lib/utils";
import { ORDER_STATUS_LABELS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Flash,
  PageHeader,
  StatusBadge,
  Table,
  tdClass,
  thClass,
} from "@/components/admin/admin-ui";

const PAGE_SIZE = 25;

const QUICK_FILTERS: { key: string; label: string; status?: OrderStatus }[] = [
  { key: "all", label: "All" },
  { key: "PAYMENT_VERIFICATION", label: "Verify payment", status: "PAYMENT_VERIFICATION" },
  { key: "PENDING_PAYMENT", label: "Awaiting pay", status: "PENDING_PAYMENT" },
  { key: "PAID", label: "Paid", status: "PAID" },
  { key: "PROCESSING", label: "Processing", status: "PROCESSING" },
  { key: "COMPLETED", label: "Completed", status: "COMPLETED" },
];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    page?: string;
    saved?: string;
    error?: string;
  }>;
}) {
  const { q, status, page, saved, error } = await searchParams;
  const query = q?.trim();
  const currentPage = Math.max(1, Number(page) || 1);
  const validStatus =
    status && status in ORDER_STATUS_LABELS
      ? (status as OrderStatus)
      : undefined;

  const where: Prisma.OrderWhereInput = {
    ...(validStatus ? { status: validStatus } : {}),
    ...(query
      ? {
          OR: [
            { orderNumber: { contains: query, mode: "insensitive" } },
            { contactEmail: { contains: query, mode: "insensitive" } },
            { contactPhone: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [orders, total, statusGroups] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        _count: { select: { items: true } },
        payments: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { method: true, status: true },
        },
      },
    }),
    prisma.order.count({ where }),
    prisma.order.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
  ]);

  const countByStatus = Object.fromEntries(
    statusGroups.map((row) => [row.status, row._count._all]),
  ) as Record<string, number>;
  const allCount = statusGroups.reduce((sum, row) => sum + row._count._all, 0);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (p: number, nextStatus = validStatus) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (nextStatus) params.set("status", nextStatus);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/mainadmin_panel/orders?${qs}` : "/mainadmin_panel/orders";
  };

  return (
    <div>
      <PageHeader
        title="Orders"
        description="Find orders, verify payments, then move them through fulfillment."
      />
      <Flash saved={saved} error={error} />

      <div className="mb-4 flex flex-wrap gap-2">
        {QUICK_FILTERS.map((filter) => {
          const active = filter.status
            ? validStatus === filter.status
            : !validStatus;
          const count = filter.status
            ? (countByStatus[filter.status] ?? 0)
            : allCount;
          return (
            <Link
              key={filter.key}
              href={pageHref(1, filter.status)}
              className={cn(
                "inline-flex items-center gap-2 rounded-[9px] border px-3 py-2 text-[13px] font-semibold transition-colors",
                active
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border)] bg-white text-[var(--text-secondary)] hover:border-[var(--accent)]/40 hover:text-[var(--navy)]",
              )}
            >
              {filter.label}
              <span
                className={cn(
                  "rounded-md px-1.5 py-0.5 text-[11px] font-bold",
                  active
                    ? "bg-white/80 text-[var(--accent)]"
                    : "bg-[var(--bg-elevated)] text-[var(--text-muted)]",
                )}
              >
                {count}
              </span>
            </Link>
          );
        })}
      </div>

      <form
        className="mb-5 flex flex-wrap items-center gap-2"
        method="get"
      >
        {validStatus ? (
          <input type="hidden" name="status" value={validStatus} />
        ) : null}
        <Input
          name="q"
          defaultValue={query}
          placeholder="Search order #, email, or phone"
          className="max-w-md"
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
        {query ? (
          <Link
            href={pageHref(1)}
            className="text-sm text-[var(--text-secondary)] hover:text-[var(--navy)]"
          >
            Clear search
          </Link>
        ) : null}
        <span className="ml-auto text-sm text-[var(--text-muted)]">
          {total} result{total === 1 ? "" : "s"}
        </span>
      </form>

      <Table>
        <thead>
          <tr>
            <th className={thClass}>Order</th>
            <th className={thClass}>Customer</th>
            <th className={thClass}>Total</th>
            <th className={thClass}>Status</th>
            <th className={thClass}>When</th>
            <th className={`${thClass} text-right`}>Action</th>
          </tr>
        </thead>
        <tbody>
          {orders.length === 0 ? (
            <tr>
              <td
                colSpan={6}
                className={`${tdClass} py-10 text-center text-[var(--text-secondary)]`}
              >
                No orders match this view.
              </td>
            </tr>
          ) : (
            orders.map((order) => {
              const latestPayment = order.payments[0];
              const needsVerify = order.status === "PAYMENT_VERIFICATION";
              return (
                <tr
                  key={order.id}
                  className={cn(
                    "transition-colors hover:bg-[var(--bg-elevated)]/70",
                    needsVerify && "bg-amber-50/40",
                  )}
                >
                  <td className={tdClass}>
                    <Link
                      href={`/mainadmin_panel/orders/${order.id}`}
                      className="font-semibold text-[var(--navy)] hover:text-[var(--accent)]"
                    >
                      {order.orderNumber}
                    </Link>
                    <div className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                      {order._count.items} item
                      {order._count.items === 1 ? "" : "s"}
                      {latestPayment
                        ? ` · ${latestPayment.method.replaceAll("_", " ")}`
                        : ""}
                    </div>
                  </td>
                  <td className={tdClass}>
                    <div className="font-medium text-[var(--navy)]">
                      {order.contactPhone}
                    </div>
                    <div className="text-[12px] text-[var(--text-secondary)]">
                      {order.contactEmail}
                    </div>
                  </td>
                  <td className={`${tdClass} font-semibold`}>
                    {formatBdt(order.totalBdt)}
                  </td>
                  <td className={tdClass}>
                    <StatusBadge status={order.status} />
                  </td>
                  <td className={`${tdClass} text-[var(--text-secondary)]`}>
                    {formatWhen(order.createdAt)}
                  </td>
                  <td className={`${tdClass} text-right`}>
                    <Link
                      href={`/mainadmin_panel/orders/${order.id}`}
                      className={cn(
                        "inline-flex rounded-[8px] px-3 py-1.5 text-[13px] font-semibold",
                        needsVerify
                          ? "bg-[var(--accent)] text-white hover:bg-[var(--accent)]/90"
                          : "border border-[var(--border)] text-[var(--navy)] hover:border-[var(--accent)] hover:text-[var(--accent)]",
                      )}
                    >
                      {needsVerify ? "Verify" : "Open"}
                    </Link>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </Table>

      {totalPages > 1 ? (
        <div className="mt-4 flex items-center justify-between text-sm text-[var(--text-secondary)]">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex gap-3">
            {currentPage > 1 ? (
              <Link
                href={pageHref(currentPage - 1)}
                className="hover:text-[var(--accent)]"
              >
                ← Previous
              </Link>
            ) : null}
            {currentPage < totalPages ? (
              <Link
                href={pageHref(currentPage + 1)}
                className="hover:text-[var(--accent)]"
              >
                Next →
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
