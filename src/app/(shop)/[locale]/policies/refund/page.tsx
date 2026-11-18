import type { Metadata } from "next";

export const metadata: Metadata = { title: "Refund policy" };

export default function RefundPage() {
  return (
    <div className="container-shell max-w-3xl py-12">
      <h1 className="text-3xl font-bold">Refund policy</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
        <p>
          If payment was received but the order is not delivered, message
          Support with your order number. We review refunds case by case.
        </p>
        <p>
          Before delivery is completed, unused orders can usually be cancelled
          or refunded after admin check.
        </p>
        <p>
          After an order is marked Completed and the coins/pack are delivered,
          refunds are only considered if delivery failed and you can show proof.
        </p>
        <p>
          Approved refunds are updated on the order as Refunded. Refund timing
          depends on bKash / Nagad / bank processing.
        </p>
      </div>
    </div>
  );
}
