import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ORDER_STATUS_LABELS, PLATFORM_LABELS } from "@/lib/constants";
import { localizePath } from "@/lib/i18n/path";
import { isLocale } from "@/lib/i18n/config";
import { formatBdt } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string; locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ orderNumber, locale: localeParam }, query] = await Promise.all([
    params,
    searchParams,
  ]);
  const locale = isLocale(localeParam) ? localeParam : "en";
  const token = query.token?.trim() ?? "";

  const order = await prisma.order.findUnique({
    where: { orderNumber: orderNumber.toUpperCase() },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  if (!order) notFound();

  const session = await auth();
  const isOwner =
    Boolean(session?.user?.id) && order.userId === session?.user?.id;
  const isStaff =
    session?.user?.role === "ADMIN" || session?.user?.role === "SUPPORT";
  const hasToken = token.length > 0 && token === order.trackingToken;

  if (!isOwner && !isStaff && !hasToken) {
    notFound();
  }

  const payment = order.payments[0];
  const tokenSuffix = `?token=${encodeURIComponent(order.trackingToken)}`;

  return (
    <div className="container-shell py-10 md:py-14">
      <Badge className="mb-3">Order confirmation</Badge>
      <h1 className="text-3xl font-bold text-[var(--text-primary)]">
        Order {order.orderNumber}
      </h1>
      <p className="mt-2 text-[var(--text-secondary)]">
        Status: {ORDER_STATUS_LABELS[order.status] ?? order.status}
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="surface p-5">
          <h2 className="font-semibold">Items</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span>
                  {item.productName} · {item.variantName}
                  {item.platform
                    ? ` · ${PLATFORM_LABELS[item.platform] ?? item.platform}`
                    : ""}
                  × {item.quantity}
                </span>
                <span>{formatBdt(item.totalPrice)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-[var(--border)] pt-4 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatBdt(order.subtotalBdt)}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span>Discount</span>
              <span>-{formatBdt(order.discountBdt)}</span>
            </div>
            <div className="mt-2 flex justify-between font-semibold">
              <span>Total</span>
              <span>{formatBdt(order.totalBdt)}</span>
            </div>
          </div>
        </div>

        <div className="surface p-5">
          <h2 className="font-semibold">Delivery & payment</h2>
          <dl className="mt-4 space-y-2 text-sm text-[var(--text-secondary)]">
            <div className="flex justify-between gap-3">
              <dt>Email</dt>
              <dd className="text-[var(--text-primary)]">{order.contactEmail}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Phone</dt>
              <dd className="text-[var(--text-primary)]">{order.contactPhone}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Platform</dt>
              <dd className="text-[var(--text-primary)]">
                {order.deliveryPlatform
                  ? PLATFORM_LABELS[order.deliveryPlatform]
                  : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Payment</dt>
              <dd className="text-[var(--text-primary)]">
                {payment?.method ?? "—"} · {payment?.status ?? "—"}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-2">
            {(order.status === "PENDING_PAYMENT" ||
              payment?.status === "PENDING") && (
              <Link
                href={localizePath(
                  `/orders/${order.orderNumber}/pay${tokenSuffix}`,
                  locale,
                )}
              >
                <Button>Submit payment proof</Button>
              </Link>
            )}
            <Link
              href={localizePath(
                `/track-order?order=${order.orderNumber}`,
                locale,
              )}
            >
              <Button variant="secondary">Track order</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
