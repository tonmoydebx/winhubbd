import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatBdt, formatWhen } from "@/lib/utils";
import { ORDER_STATUS_LABELS, PLATFORM_LABELS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyValue } from "@/components/admin/copy-value";
import {
  Field,
  Flash,
  StatusBadge,
  selectClass,
} from "@/components/admin/admin-ui";
import {
  updateOrderNote,
  updateOrderStatus,
} from "@/lib/admin/actions";
import { OrderActionsPanel } from "@/components/admin/order-actions-panel";
import {
  isManualPaymentMethod,
  PAYMENT_METHOD_LABELS,
} from "@/lib/payments/methods";

export default async function AdminOrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const [{ id }, { saved, error }, session] = await Promise.all([
    params,
    searchParams,
    auth(),
  ]);

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      user: { select: { id: true, name: true, email: true } },
      coupon: { select: { code: true } },
      payments: {
        orderBy: { createdAt: "desc" },
        include: {
          transactions: { orderBy: { createdAt: "desc" }, take: 5 },
        },
      },
    },
  });

  if (!order) notFound();

  const isStrictAdmin = session?.user?.role === "ADMIN";
  const returnTo = `/mainadmin_panel/orders/${order.id}`;
  const hasVerifiedPayment = order.payments.some((p) => p.status === "COMPLETED");
  const hasRefundedPayment = order.payments.some((p) => p.status === "REFUNDED");
  const canRefund =
    isStrictAdmin && hasVerifiedPayment && order.status !== "REFUNDED";
  const isTerminal =
    order.status === "COMPLETED" ||
    order.status === "CANCELLED" ||
    order.status === "REFUNDED" ||
    order.status === "FAILED";

  const primaryPayment =
    order.payments.find((p) => p.status === "COMPLETED") ?? order.payments[0];

  const pendingPayment = order.payments.find(
    (p) =>
      isManualPaymentMethod(p.method) &&
      p.status === "AWAITING_VERIFICATION" &&
      (order.status === "PENDING_PAYMENT" ||
        order.status === "PAYMENT_VERIFICATION"),
  );

  const confirmablePayment =
    !pendingPayment &&
    !hasVerifiedPayment &&
    !isTerminal &&
    primaryPayment &&
    isManualPaymentMethod(primaryPayment.method) &&
    (primaryPayment.status === "PENDING" ||
      primaryPayment.status === "FAILED")
      ? primaryPayment
      : null;

  const statusOptions = Object.entries(ORDER_STATUS_LABELS).filter(
    ([value]) => value !== "REFUNDED" && value !== order.status,
  );

  const platformLabel = order.deliveryPlatform
    ? (PLATFORM_LABELS[order.deliveryPlatform] ?? order.deliveryPlatform)
    : "—";

  const paymentLabel = primaryPayment
    ? (PAYMENT_METHOD_LABELS[primaryPayment.method] ??
      primaryPayment.method.replaceAll("_", " "))
    : "No payment";

  return (
    <div className="mx-auto max-w-5xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Link
            href="/mainadmin_panel/orders"
            className="text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)]"
          >
            ← Orders
          </Link>
          <span className="text-[var(--border-strong)]">/</span>
          <h1 className="truncate font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--navy)]">
            {order.orderNumber}
          </h1>
          <StatusBadge status={order.status} />
        </div>
        <p className="text-right text-lg font-bold text-[var(--navy)]">
          {formatBdt(order.totalBdt)}
        </p>
      </div>

      <p className="text-[12px] text-[var(--text-muted)]">
        {formatWhen(order.createdAt)}
        {order.completedAt ? ` · Done ${formatWhen(order.completedAt)}` : ""}
      </p>

      <Flash saved={saved} error={error} />

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)] lg:items-start">
        <section className="rounded-[12px] border border-[var(--border)] bg-white p-3 shadow-[var(--shadow-soft)] sm:p-4">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <CopyValue label="Phone" value={order.contactPhone} large />
            <CopyValue
              label="Sender"
              value={primaryPayment?.senderNumber ?? "—"}
              large
            />
            <CopyValue
              label="Transaction ID"
              value={primaryPayment?.transactionId ?? "—"}
              large
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Payment
              </p>
              <div className="mt-1.5 flex min-h-[3rem] flex-col justify-center rounded-[9px] border border-[var(--border)] bg-[var(--bg-elevated)]/50 px-3 py-2">
                <p className="text-[14px] font-semibold text-[var(--navy)]">
                  {paymentLabel}
                </p>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  {platformLabel}
                  {primaryPayment
                    ? ` · ${primaryPayment.status.replaceAll("_", " ")}`
                    : ""}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 border-t border-[var(--border)] pt-2.5 text-[12px] text-[var(--text-secondary)]">
            <span>
              Email:{" "}
              <span className="font-medium text-[var(--navy)]">
                {order.contactEmail}
              </span>
            </span>
            <span>
              Account:{" "}
              <span className="font-medium text-[var(--navy)]">
                {order.user ? (order.user.name ?? order.user.email) : "Guest"}
              </span>
            </span>
            {(order.coupon?.code ?? order.couponCode) ? (
              <span>
                Coupon:{" "}
                <span className="font-medium text-[var(--navy)]">
                  {order.coupon?.code ?? order.couponCode}
                </span>
              </span>
            ) : null}
          </div>

          {order.customerNote ? (
            <p className="mt-2 rounded-[8px] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[13px] text-[var(--text-secondary)]">
              Customer note: {order.customerNote}
            </p>
          ) : null}

          <div className="mt-3 border-t border-[var(--border)] pt-3">
            <h2 className="mb-2 text-[13px] font-bold text-[var(--navy)]">
              Items
            </h2>
            <ul className="divide-y divide-[var(--border)]">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[var(--navy)]">
                      {item.productName}
                      <span className="font-medium text-[var(--text-secondary)]">
                        {" "}
                        · {item.variantName}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {item.platform
                        ? (PLATFORM_LABELS[item.platform] ?? item.platform)
                        : null}
                      {item.sku ? ` · ${item.sku}` : ""}
                      {` · ×${item.quantity}`}
                    </p>
                  </div>
                  <p className="shrink-0 text-[13px] font-semibold tabular-nums text-[var(--navy)]">
                    {formatBdt(item.totalPrice)}
                  </p>
                </li>
              ))}
            </ul>
            {order.discountBdt > 0 ? (
              <div className="mt-2 flex justify-between border-t border-[var(--border)] pt-2 text-[13px]">
                <span className="text-[var(--text-secondary)]">
                  Discount{order.couponCode ? ` (${order.couponCode})` : ""}
                </span>
                <span>− {formatBdt(order.discountBdt)}</span>
              </div>
            ) : null}
          </div>
        </section>

        <div className="space-y-3 lg:sticky lg:top-20">
          <OrderActionsPanel
            orderId={order.id}
            orderStatus={order.status}
            orderTotalBdt={order.totalBdt}
            returnTo={returnTo}
            hasVerifiedPayment={hasVerifiedPayment}
            canRefund={canRefund}
            pendingPayment={pendingPayment}
            confirmablePayment={confirmablePayment}
          />

          <details className="rounded-[12px] border border-[var(--border)] bg-white shadow-[var(--shadow-soft)]">
            <summary className="cursor-pointer list-none px-3 py-2.5 text-[13px] font-semibold text-[var(--navy)] sm:px-4 [&::-webkit-details-marker]:hidden">
              <span className="inline-flex w-full items-center justify-between gap-2">
                More
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  Note · status · history
                </span>
              </span>
            </summary>

            <div className="space-y-4 border-t border-[var(--border)] px-3 py-3 sm:px-4">
              <form action={updateOrderNote} className="space-y-2">
                <input type="hidden" name="orderId" value={order.id} />
                <input type="hidden" name="returnTo" value={returnTo} />
                <Field label="Internal note" htmlFor="adminNote">
                  <Textarea
                    id="adminNote"
                    name="adminNote"
                    defaultValue={order.adminNote ?? ""}
                    maxLength={2000}
                    className="min-h-[72px]"
                    placeholder="Not visible to customer"
                  />
                </Field>
                <Button type="submit" size="sm" variant="secondary">
                  Save note
                </Button>
              </form>

              {!isTerminal ? (
                <form
                  action={updateOrderStatus}
                  className="space-y-2 border-t border-[var(--border)] pt-3"
                >
                  <input type="hidden" name="orderId" value={order.id} />
                  <input type="hidden" name="returnTo" value={returnTo} />
                  <Field label="Change status" htmlFor="status">
                    <select
                      id="status"
                      name="status"
                      className={`${selectClass} h-9`}
                      defaultValue=""
                    >
                      <option value="" disabled>
                        Select…
                      </option>
                      {statusOptions.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Button type="submit" size="sm" variant="secondary">
                    Update status
                  </Button>
                </form>
              ) : null}

              {order.payments.length > 0 ? (
                <div className="border-t border-[var(--border)] pt-3">
                  <p className="mb-2 text-[13px] font-semibold text-[var(--navy)]">
                    Payment history
                  </p>
                  <ul className="space-y-1.5 text-[13px]">
                    {order.payments.map((payment) => (
                      <li
                        key={payment.id}
                        className="rounded-[8px] border border-[var(--border)] px-2.5 py-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            {PAYMENT_METHOD_LABELS[payment.method] ??
                              payment.method}{" "}
                            · {formatBdt(payment.amountBdt)}
                          </span>
                          <StatusBadge status={payment.status} />
                        </div>
                        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                          {formatWhen(payment.createdAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {order.status === "REFUNDED" || hasRefundedPayment ? (
                <p className="border-t border-[var(--border)] pt-3 text-[13px] text-[var(--text-secondary)]">
                  Already marked refunded.
                </p>
              ) : null}
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
