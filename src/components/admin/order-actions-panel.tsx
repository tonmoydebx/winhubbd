import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  adminConfirmManualPayment,
  updateOrderStatus,
  verifyPayment,
} from "@/lib/admin/actions";
import { PAYMENT_METHOD_LABELS } from "@/lib/payments/methods";
import { formatBdt } from "@/lib/utils";
import type { PaymentMethod } from "@prisma/client";

type Step = {
  status: string;
  label: string;
  variant?: "default" | "secondary" | "danger";
};

export function OrderActionsPanel({
  orderId,
  orderStatus,
  orderTotalBdt,
  returnTo,
  hasVerifiedPayment,
  canRefund,
  pendingPayment,
  confirmablePayment,
}: {
  orderId: string;
  orderStatus: string;
  orderTotalBdt: number;
  returnTo: string;
  hasVerifiedPayment: boolean;
  canRefund: boolean;
  pendingPayment?: {
    id: string;
    method: PaymentMethod;
    amountBdt: number;
    senderNumber?: string | null;
    transactionId?: string | null;
    manualNote?: string | null;
  } | null;
  confirmablePayment?: {
    id: string;
    method: PaymentMethod;
  } | null;
}) {
  const isTerminal = ["COMPLETED", "CANCELLED", "REFUNDED", "FAILED"].includes(
    orderStatus,
  );

  const steps: Step[] = [];
  if (orderStatus === "PAID" && hasVerifiedPayment) {
    steps.push({ status: "PROCESSING", label: "Start processing" });
  }
  if (orderStatus === "PROCESSING" && hasVerifiedPayment) {
    steps.push({ status: "COMPLETED", label: "Mark completed" });
  }
  if (orderStatus === "PAID" && hasVerifiedPayment) {
    steps.push({
      status: "COMPLETED",
      label: "Mark completed",
      variant: "secondary",
    });
  }
  if (
    !isTerminal &&
    !hasVerifiedPayment &&
    ["PENDING_PAYMENT", "PAYMENT_VERIFICATION", "FAILED"].includes(orderStatus)
  ) {
    steps.push({
      status: "CANCELLED",
      label: "Cancel order",
      variant: "danger",
    });
  }

  const canApprovePending =
    pendingPayment != null && pendingPayment.amountBdt === orderTotalBdt;

  return (
    <section className="rounded-[12px] border border-[var(--border)] bg-white p-3 shadow-[var(--shadow-soft)] sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-[14px] font-bold text-[var(--navy)]">Actions</h2>
        <p className="text-[11px] text-[var(--text-muted)]">
          {pendingPayment
            ? "Payment waiting for approval"
            : confirmablePayment
              ? "Waiting for customer Trx — or enter it below"
              : isTerminal
                ? "Order finished"
                : "Update this order"}
        </p>
      </div>

      {pendingPayment ? (
        <div className="mb-3 space-y-2 rounded-[10px] border border-amber-200 bg-amber-50 p-3">
          <p className="text-[13px] font-semibold text-amber-950">
            Approve{" "}
            {PAYMENT_METHOD_LABELS[pendingPayment.method] ??
              pendingPayment.method}{" "}
            · {formatBdt(pendingPayment.amountBdt)}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <form action={verifyPayment} className="space-y-2">
              <input type="hidden" name="paymentId" value={pendingPayment.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <input type="hidden" name="decision" value="approve" />
              <Input
                name="note"
                maxLength={300}
                placeholder="Note (optional)"
                className="h-9 bg-white"
              />
              <Button
                type="submit"
                size="sm"
                className="w-full"
                disabled={!canApprovePending}
              >
                Approve payment
              </Button>
            </form>
            <form action={verifyPayment} className="space-y-2">
              <input type="hidden" name="paymentId" value={pendingPayment.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <input type="hidden" name="decision" value="reject" />
              <Input
                name="note"
                maxLength={300}
                placeholder="Reject reason"
                className="h-9 bg-white"
              />
              <Button type="submit" size="sm" variant="danger" className="w-full">
                Reject payment
              </Button>
            </form>
          </div>
          {!canApprovePending ? (
            <p className="text-[12px] text-amber-900">
              Amount does not match order total ({formatBdt(orderTotalBdt)}).
            </p>
          ) : null}
        </div>
      ) : null}

      {!pendingPayment && confirmablePayment ? (
        <form
          action={adminConfirmManualPayment}
          className="mb-3 space-y-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg-primary)]/40 p-3"
        >
          <input type="hidden" name="paymentId" value={confirmablePayment.id} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <p className="text-[13px] font-semibold text-[var(--navy)]">
            Enter payment &amp; approve
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              name="senderNumber"
              required
              placeholder="Sender number"
              className="h-9"
            />
            <Input
              name="transactionId"
              required
              placeholder="Transaction ID"
              className="h-9"
            />
          </div>
          <Input
            name="note"
            maxLength={300}
            placeholder="Note (optional)"
            className="h-9"
          />
          <Button type="submit" size="sm" className="w-full sm:w-auto">
            Approve payment
          </Button>
        </form>
      ) : null}

      {steps.length > 0 || canRefund ? (
        <div className="flex flex-wrap gap-2">
          {steps.map((step) => (
            <form key={`${step.status}-${step.label}`} action={updateOrderStatus}>
              <input type="hidden" name="orderId" value={orderId} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <input type="hidden" name="status" value={step.status} />
              <Button
                type="submit"
                size="sm"
                variant={step.variant ?? "default"}
              >
                {step.label}
              </Button>
            </form>
          ))}
          {canRefund ? (
            <form action={updateOrderStatus}>
              <input type="hidden" name="orderId" value={orderId} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <input type="hidden" name="status" value="REFUNDED" />
              <Button type="submit" size="sm" variant="danger">
                Mark refunded
              </Button>
            </form>
          ) : null}
        </div>
      ) : null}

      {!pendingPayment && !confirmablePayment && steps.length === 0 && !canRefund ? (
        <p className="text-sm text-[var(--text-secondary)]">
          No actions needed right now.
        </p>
      ) : null}
    </section>
  );
}
