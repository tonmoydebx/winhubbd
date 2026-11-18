import Link from "next/link";
import { PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { updatePaymentSettings } from "@/lib/admin/actions";
import { getPaymentProviderStatus } from "@/lib/payments";
import {
  PAYMENT_ENABLE_KEYS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/payments/methods";
import { getSettings } from "@/lib/settings";
import { formatBdt, formatWhen } from "@/lib/utils";
import { Flash } from "@/components/admin/admin-ui";
import { PaymentVerifyActions } from "@/components/admin/payment-verify-actions";

export const metadata = { title: "Payments | Admin" };

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [awaiting, recent, providers, settings] = await Promise.all([
    prisma.payment.findMany({
      where: { status: PaymentStatus.AWAITING_VERIFICATION },
      orderBy: { createdAt: "asc" },
      take: 40,
      select: {
        id: true,
        amountBdt: true,
        method: true,
        transactionId: true,
        createdAt: true,
        order: {
          select: {
            id: true,
            orderNumber: true,
            user: { select: { name: true, email: true } },
          },
        },
      },
    }),
    prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        id: true,
        amountBdt: true,
        method: true,
        status: true,
        transactionId: true,
        createdAt: true,
        order: { select: { id: true, orderNumber: true } },
      },
    }),
    getPaymentProviderStatus(),
    getSettings(),
  ]);

  const saved =
    typeof params.saved === "string" ? params.saved : undefined;
  const flashError =
    typeof params.error === "string" ? params.error : undefined;

  return (
    <div className="space-y-8">
      <Flash saved={saved} error={flashError} />

      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--text-muted)]">
            Finance
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--navy)]">
            Payments
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Toggle methods, edit numbers, and verify transfers.
          </p>
        </div>
        <Link
          href="/mainadmin_panel/orders"
          className="rounded-full border border-[var(--border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--navy)]"
        >
          Orders →
        </Link>
      </header>

      <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-sm">
        <div className="border-b border-[var(--border)] px-5 py-4">
          <h2 className="text-sm font-bold text-[var(--navy)]">
            Methods &amp; numbers
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Off = hidden at checkout. Ready needs numbers (manual) or server env
            (gateways).
          </p>
        </div>
        <form action={updatePaymentSettings} className="space-y-0">
          <input type="hidden" name="returnTo" value="/mainadmin_panel/payments" />

          <ul className="divide-y divide-[var(--border)]">
            {providers.map((p) => {
              const enableKey = PAYMENT_ENABLE_KEYS[p.method];
              return (
                <li
                  key={p.method}
                  className="flex flex-wrap items-center gap-4 px-5 py-4"
                >
                  <div className="min-w-[10rem] flex-1">
                    <p className="font-semibold text-[var(--navy)]">{p.label}</p>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {p.description}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                      p.active
                        ? "bg-emerald-100 text-emerald-800"
                        : p.enabled
                          ? "bg-amber-100 text-amber-900"
                          : "bg-zinc-100 text-zinc-600"
                    }`}
                  >
                    {p.active ? "Live" : p.enabled ? "Not ready" : "Off"}
                  </span>
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[var(--navy)]">
                    <input
                      type="checkbox"
                      name={enableKey}
                      value="true"
                      defaultChecked={p.enabled}
                      className="size-4 rounded border-[var(--border)]"
                    />
                    On
                  </label>
                </li>
              );
            })}
          </ul>

          <div className="grid gap-4 border-t border-[var(--border)] bg-[var(--bg-primary)]/60 px-5 py-5 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-semibold text-[var(--navy)]">bKash number</span>
              <input
                name="manual_bkash_number"
                defaultValue={settings.manual_bkash_number ?? ""}
                className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2.5"
                placeholder="01XXXXXXXXX"
              />
            </label>
            <label className="block text-sm">
              <span className="font-semibold text-[var(--navy)]">Nagad number</span>
              <input
                name="manual_nagad_number"
                defaultValue={settings.manual_nagad_number ?? ""}
                className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2.5"
                placeholder="01XXXXXXXXX"
              />
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="font-semibold text-[var(--navy)]">Bank details</span>
              <textarea
                name="manual_bank_details"
                rows={3}
                defaultValue={settings.manual_bank_details ?? ""}
                className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2.5"
                placeholder="Bank, account name, number, routing…"
              />
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="font-semibold text-[var(--navy)]">
                Support WhatsApp
              </span>
              <input
                name="support_whatsapp"
                defaultValue={settings.support_whatsapp ?? ""}
                className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2.5"
                placeholder="8801XXXXXXXXX"
              />
            </label>
          </div>

          <div className="flex justify-end border-t border-[var(--border)] px-5 py-4">
            <button
              type="submit"
              className="rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-white shadow-sm"
            >
              Save payment settings
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-sm">
        <div className="border-b border-[var(--border)] px-5 py-4">
          <h2 className="text-sm font-bold text-[var(--navy)]">
            Awaiting verification
            {awaiting.length > 0 ? (
              <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">
                {awaiting.length}
              </span>
            ) : null}
          </h2>
        </div>
        {awaiting.length === 0 ? (
          <p className="px-5 py-8 text-sm text-[var(--text-muted)]">
            Nothing waiting — new manual payments show up here.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {awaiting.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--navy)]">
                    {p.order.orderNumber} · {formatBdt(p.amountBdt)}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                    {PAYMENT_METHOD_LABELS[p.method] ?? p.method}
                    {p.transactionId ? ` · TRX ${p.transactionId}` : ""}
                    {" · "}
                    {p.order.user?.name || p.order.user?.email || "Guest"}
                    {" · "}
                    {formatWhen(p.createdAt)}
                  </p>
                </div>
                <PaymentVerifyActions
                  paymentId={p.id}
                  returnTo="/mainadmin_panel/payments"
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-sm">
        <div className="border-b border-[var(--border)] px-5 py-4">
          <h2 className="text-sm font-bold text-[var(--navy)]">Recent</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--bg-primary)]/80 text-xs uppercase tracking-wide text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3 font-semibold">Order</th>
                <th className="px-5 py-3 font-semibold">Method</th>
                <th className="px-5 py-3 font-semibold">Amount</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {recent.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3 font-medium text-[var(--navy)]">
                    <Link
                      href={`/mainadmin_panel/orders/${p.order.id}`}
                      className="hover:underline"
                    >
                      {p.order.orderNumber}
                    </Link>
                    {p.transactionId ? (
                      <span className="mt-0.5 block text-xs text-[var(--text-muted)]">
                        TRX {p.transactionId}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-3 text-[var(--text-muted)]">
                    {PAYMENT_METHOD_LABELS[p.method] ?? p.method}
                  </td>
                  <td className="px-5 py-3">{formatBdt(p.amountBdt)}</td>
                  <td className="px-5 py-3">
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-semibold text-zinc-700">
                      {p.status.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-[var(--text-muted)]">
                    {formatWhen(p.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
