import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CreditCard,
  Package,
  Settings,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { getDashboardAudit } from "@/lib/admin/metrics";
import { Card, Flash, StatusBadge } from "@/components/admin/admin-ui";
import { buttonVariants } from "@/components/ui/button";
import { cn, formatBdt, formatWhen } from "@/lib/utils";

const PERIODS = [
  { key: "day", label: "Today" },
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
  { key: "all", label: "All time" },
] as const;

type PeriodKey = (typeof PERIODS)[number]["key"];

function MetricCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-[16px] border bg-white p-4 shadow-[var(--shadow-soft)] sm:p-5",
        accent
          ? "border-[var(--accent)]/25 bg-gradient-to-br from-white to-[var(--accent-soft)]"
          : "border-[var(--border)]",
      )}
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
        {label}
      </p>
      <p className="mt-2 text-[1.4rem] font-bold tracking-tight text-[var(--navy)] sm:text-[1.55rem]">
        {value}
      </p>
      {hint ? (
        <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{hint}</p>
      ) : null}
    </div>
  );
}

function PeriodStrip({
  title,
  periods,
  render,
}: {
  title: string;
  periods: Record<
    PeriodKey,
    {
      orders: number;
      revenueBdt: number;
      paidOrders: number;
      completed: number;
      pending: number;
      aovBdt: number;
    }
  >;
  render: (p: (typeof periods)[PeriodKey]) => {
    value: string | number;
    hint: string;
  };
}) {
  return (
    <section className="overflow-hidden rounded-[18px] border border-[var(--border)] bg-white shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-[var(--accent-soft)] text-[var(--accent)]">
            <TrendingUp className="h-4 w-4" />
          </span>
          <h2 className="text-sm font-bold text-[var(--navy)]">{title}</h2>
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
          Asia/Dhaka
        </p>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4">
        {PERIODS.map((period, index) => {
          const data = render(periods[period.key]);
          return (
            <div
              key={period.key}
              className={cn(
                "px-4 py-4 sm:px-5",
                index > 0 && "border-t border-[var(--border)] sm:border-t-0",
                index % 2 === 1 && "sm:border-l",
                index >= 2 && "xl:border-t-0 xl:border-l",
              )}
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                {period.label}
              </p>
              <p className="mt-2 text-[1.35rem] font-bold tracking-tight text-[var(--navy)]">
                {data.value}
              </p>
              <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
                {data.hint}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const session = await auth();
  const { saved, error } = await searchParams;
  const firstName =
    session?.user?.name?.trim()?.split(/\s+/)[0] ||
    session?.user?.email?.split("@")[0] ||
    "Admin";

  const audit = await getDashboardAudit();
  const { periods, awaitingPayments, totalCustomers, activeProducts } = audit;
  const pendingOrders = periods.all.pending;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
            Dashboard
          </p>
          <h1 className="mt-1.5 font-[family-name:var(--font-display)] text-[1.8rem] font-semibold tracking-tight text-[var(--navy)] sm:text-[2rem]">
            Hello, {firstName}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-[var(--text-secondary)]">
            Live sales audit — daily, weekly, monthly, and all-time — plus
            queues that need action.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/mainadmin_panel/orders"
            className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}
          >
            Review orders
          </Link>
          <Link
            href="/mainadmin_panel/payments"
            className={cn(buttonVariants({ size: "sm" }))}
          >
            Verify payments
          </Link>
        </div>
      </div>

      <Flash saved={saved} error={error} />

      {(pendingOrders > 0 || awaitingPayments > 0) && (
        <div className="flex flex-col gap-3 rounded-[16px] border border-amber-200 bg-gradient-to-r from-amber-50 to-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
            <div>
              <p className="text-sm font-bold text-[var(--navy)]">
                Needs attention
              </p>
              <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                {pendingOrders > 0
                  ? `${pendingOrders} order${pendingOrders === 1 ? "" : "s"} waiting`
                  : null}
                {pendingOrders > 0 && awaitingPayments > 0 ? " · " : null}
                {awaitingPayments > 0
                  ? `${awaitingPayments} payment${awaitingPayments === 1 ? "" : "s"} to verify`
                  : null}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {pendingOrders > 0 ? (
              <Link
                href="/mainadmin_panel/orders?status=PAYMENT_VERIFICATION"
                className={cn(
                  buttonVariants({ variant: "secondary", size: "sm" }),
                )}
              >
                Open orders
              </Link>
            ) : null}
            {awaitingPayments > 0 ? (
              <Link
                href="/mainadmin_panel/payments"
                className={cn(buttonVariants({ size: "sm" }))}
              >
                Verify payments
              </Link>
            ) : null}
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Awaiting verify"
          value={awaitingPayments}
          hint="Payments queue"
          accent={awaitingPayments > 0}
        />
        <MetricCard
          label="Pending orders"
          value={pendingOrders}
          hint="Pay / verify in progress"
        />
        <MetricCard
          label="Active products"
          value={activeProducts}
          hint={`${totalCustomers} customers`}
        />
        <MetricCard
          label="All-time AOV"
          value={formatBdt(periods.all.aovBdt)}
          hint={`${periods.all.paidOrders} paid orders`}
        />
      </div>

      <PeriodStrip
        title="Revenue audit"
        periods={periods}
        render={(p) => ({
          value: formatBdt(p.revenueBdt),
          hint: `${p.paidOrders} paid · AOV ${formatBdt(p.aovBdt)}`,
        })}
      />

      <PeriodStrip
        title="Order volume"
        periods={periods}
        render={(p) => ({
          value: p.orders,
          hint: `${p.completed} completed · ${p.pending} pending`,
        })}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(
          [
            {
              href: "/mainadmin_panel/products",
              title: "Products",
              copy: "Packs, prices, images",
              icon: Package,
            },
            {
              href: "/mainadmin_panel/orders",
              title: "Orders",
              copy: "Track deliveries",
              icon: ShoppingBag,
            },
            {
              href: "/mainadmin_panel/payments",
              title: "Payments",
              copy: "bKash / Nagad proofs",
              icon: CreditCard,
            },
            {
              href: "/mainadmin_panel/settings",
              title: "Settings",
              copy: "WhatsApp & numbers",
              icon: Settings,
            },
          ] as const
        ).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group flex items-start gap-3 rounded-[16px] border border-[var(--border)] bg-white p-4 shadow-[var(--shadow-soft)] transition-colors hover:border-[var(--accent)]"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--accent-soft)] text-[var(--accent)]">
              <item.icon className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[var(--navy)]">
                  {item.title}
                </span>
                <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
              </span>
              <span className="mt-0.5 block text-[12px] text-[var(--text-secondary)]">
                {item.copy}
              </span>
            </span>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <Card
          title="Recent orders"
          action={
            <Link
              href="/mainadmin_panel/orders"
              className="text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              View all
            </Link>
          }
        >
          {audit.recentOrders.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              No orders yet. New checkouts will show up here.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {audit.recentOrders.map((order) => (
                <li
                  key={order.id}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/mainadmin_panel/orders/${order.id}`}
                      className="font-semibold text-[var(--navy)] hover:text-[var(--accent)]"
                    >
                      {order.orderNumber}
                    </Link>
                    <p className="truncate text-[12px] text-[var(--text-muted)]">
                      {order.contactEmail} · {formatWhen(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="font-semibold text-[var(--navy)]">
                      {formatBdt(order.totalBdt)}
                    </span>
                    <StatusBadge status={order.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="This month by status"
          action={
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)]">
              <Users className="h-3.5 w-3.5" />
              Audit
            </span>
          }
        >
          {audit.monthStatusBreakdown.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              No orders this month yet.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {audit.monthStatusBreakdown.map((row) => (
                <li
                  key={row.status}
                  className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg-primary)]/50 px-3 py-2.5"
                >
                  <StatusBadge status={row.status} />
                  <span className="text-sm font-bold tabular-nums text-[var(--navy)]">
                    {row.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
