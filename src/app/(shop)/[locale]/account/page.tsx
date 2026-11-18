import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, Headphones, Package, ShoppingBag } from "lucide-react";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ORDER_STATUS_LABELS, SITE_NAME } from "@/lib/constants";
import { isLocale } from "@/lib/i18n/config";
import { localizePath } from "@/lib/i18n/path";
import { PAYMENT_METHOD_LABELS } from "@/lib/payments/methods";
import { cn, formatBdt, formatWhen } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";

function statusTone(status: string) {
  if (
    status === "COMPLETED" ||
    status === "PAID" ||
    status === "PROCESSING" ||
    status === "RESOLVED"
  ) {
    return "border-emerald-200 bg-emerald-50 text-[var(--success)]";
  }
  if (
    status === "PENDING_PAYMENT" ||
    status === "PAYMENT_VERIFICATION" ||
    status === "PENDING" ||
    status === "AWAITING_VERIFICATION" ||
    status === "OPEN" ||
    status === "IN_PROGRESS"
  ) {
    return "border-amber-200 bg-amber-50 text-[var(--warning)]";
  }
  if (
    status === "FAILED" ||
    status === "CANCELLED" ||
    status === "REFUNDED" ||
    status === "CLOSED"
  ) {
    return "border-red-200 bg-red-50 text-[var(--danger)]";
  }
  return "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]";
}

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  const locale = isLocale(localeParam) ? localeParam : "en";
  const session = await auth();
  if (!session?.user) {
    redirect(
      localizePath(
        `/login?callbackUrl=${encodeURIComponent(localizePath("/account", locale))}`,
        locale,
      ),
    );
  }

  const [orders, tickets] = await Promise.all([
    prisma.order.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: {
        payments: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { method: true, status: true },
        },
      },
    }),
    prisma.supportTicket.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const displayName = session.user.name?.trim() || "Player";
  const isStaff =
    session.user.role === "ADMIN" || session.user.role === "SUPPORT";

  return (
    <div className="account-page pb-16">
      <section className="account-band relative isolate overflow-hidden border-b border-[var(--border)]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,#101826_0%,#162033_48%,#0f1a18_100%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-20 top-[-40%] h-[22rem] w-[22rem] rounded-full bg-[radial-gradient(circle,rgba(13,92,77,0.38),transparent_68%)] blur-2xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 bottom-[-50%] h-[20rem] w-[20rem] rounded-full bg-[radial-gradient(circle,rgba(249,115,22,0.2),transparent_70%)] blur-2xl"
        />
        <div
          aria-hidden
          className="account-band-grid pointer-events-none absolute inset-0 opacity-[0.12]"
        />

        <div className="container-shell relative account-band-copy py-10 sm:py-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#f97316]">
            {SITE_NAME} · Account
          </p>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-[2.15rem] font-semibold leading-[1.05] tracking-[-0.03em] text-white sm:text-[2.55rem]">
            {displayName}
          </h1>
          <p className="mt-2 max-w-xl text-[14px] text-white/68 sm:text-[15px]">
            {session.user.email}
          </p>
          <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-white/55">
            Track top-ups, payment status, and support from one place.
          </p>

          <div className="mt-7 flex flex-wrap gap-2.5">
            <Link
              href={localizePath("/#game-shop", locale)}
              className={cn(
                buttonVariants({ size: "default" }),
                "border-transparent bg-[#f97316] text-white hover:bg-[#ea580c]",
              )}
            >
              <ShoppingBag className="h-4 w-4" />
              Continue shopping
            </Link>
            <Link
              href={localizePath("/track-order", locale)}
              className={cn(
                buttonVariants({ variant: "secondary", size: "default" }),
                "border-white/15 bg-white/8 text-white hover:bg-white/14",
              )}
            >
              Track order
            </Link>
            <Link
              href={localizePath("/support", locale)}
              className={cn(
                buttonVariants({ variant: "secondary", size: "default" }),
                "border-white/15 bg-white/8 text-white hover:bg-white/14",
              )}
            >
              <Headphones className="h-4 w-4" />
              Support
            </Link>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: `/${locale}` });
              }}
            >
              <Button
                type="submit"
                variant="ghost"
                className="text-white/70 hover:bg-white/10 hover:text-white"
              >
                Sign out
              </Button>
            </form>
          </div>

          {isStaff && (
            <Link
              href="/mainadmin_panel"
              className="mt-5 inline-flex text-sm font-medium text-[#c8f06a] transition-colors hover:text-white"
            >
              Open admin dashboard
              <ChevronRight className="ml-0.5 h-4 w-4" />
            </Link>
          )}
        </div>
      </section>

      <div className="container-shell account-sections mt-8 space-y-8 md:mt-10">
        <section className="account-section">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Orders</p>
              <h2 className="section-title mt-1.5 text-[1.35rem] sm:text-[1.5rem]">
                Your orders
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Status, payment method, and amount in one list.
              </p>
            </div>
            <Package className="hidden h-5 w-5 text-[var(--accent)] sm:block" />
          </div>

          {orders.length === 0 ? (
            <div className="surface-quiet px-5 py-8 text-center">
              <p className="text-sm text-[var(--text-secondary)]">
                No orders yet. Pick a pack and checkout when you are ready.
              </p>
              <Link
                href={localizePath("/#game-shop", locale)}
                className={cn(buttonVariants({ size: "sm" }), "mt-4")}
              >
                Browse shop
              </Link>
            </div>
          ) : (
            <ul className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-white shadow-[var(--shadow-soft)]">
              {orders.map((order, index) => {
                const payment = order.payments[0];
                const methodLabel = payment
                  ? (PAYMENT_METHOD_LABELS[payment.method] ?? payment.method)
                  : null;

                return (
                  <li
                    key={order.id}
                    className={cn(
                      index > 0 && "border-t border-[var(--border)]",
                    )}
                  >
                    <Link
                      href={localizePath(
                        `/orders/${order.orderNumber}`,
                        locale,
                      )}
                      className="group flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--accent-soft)] sm:gap-4 sm:px-5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold tracking-tight text-[var(--navy)]">
                            {order.orderNumber}
                          </span>
                          <span
                            className={cn(
                              "inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                              statusTone(order.status),
                            )}
                          >
                            {ORDER_STATUS_LABELS[order.status] ?? order.status}
                          </span>
                        </div>
                        <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                          {formatWhen(order.createdAt)}
                          {methodLabel ? ` · ${methodLabel}` : ""}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-[var(--accent)]">
                        {formatBdt(order.totalBdt)}
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="account-section">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Support</p>
              <h2 className="section-title mt-1.5 text-[1.35rem] sm:text-[1.5rem]">
                Support requests
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Recent tickets tied to your account.
              </p>
            </div>
            <Link
              href={localizePath("/support", locale)}
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              New request
            </Link>
          </div>

          {tickets.length === 0 ? (
            <div className="surface-quiet px-5 py-7 text-center sm:text-left">
              <p className="text-sm text-[var(--text-secondary)]">
                No support tickets yet. Need help with a payment or delivery?
              </p>
              <Link
                href={localizePath("/support", locale)}
                className={cn(buttonVariants({ size: "sm" }), "mt-4")}
              >
                Contact support
              </Link>
            </div>
          ) : (
            <ul className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-white shadow-[var(--shadow-soft)]">
              {tickets.map((ticket, index) => (
                <li
                  key={ticket.id}
                  className={cn(
                    "px-4 py-3.5 sm:px-5",
                    index > 0 && "border-t border-[var(--border)]",
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-[var(--navy)]">
                      {ticket.subject}
                    </p>
                    <span
                      className={cn(
                        "inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                        statusTone(ticket.status),
                      )}
                    >
                      {ticket.status.replaceAll("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                    {formatWhen(ticket.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
