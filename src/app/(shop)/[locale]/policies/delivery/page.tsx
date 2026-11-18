import type { Metadata } from "next";

export const metadata: Metadata = { title: "Delivery policy" };

export default function DeliveryPage() {
  return (
    <div className="container-shell max-w-3xl py-12">
      <h1 className="text-3xl font-bold">Delivery policy</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
        <p>
          Delivery starts after payment is verified. Most orders are completed
          during business hours, usually within the time shown on the product
          page.
        </p>
        <p>
          We deliver coins and packs digitally using the account details you
          provide at checkout.
        </p>
        <p>
          Use Track order with your order number and checkout email to see
          status updates (Pending → Verification → Processing → Completed).
        </p>
      </div>
    </div>
  );
}
