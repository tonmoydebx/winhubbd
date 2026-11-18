import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/constants";

export const metadata: Metadata = { title: "Terms and conditions" };

export default function TermsPage() {
  return (
    <div className="container-shell max-w-3xl py-12">
      <h1 className="text-3xl font-bold">Terms and conditions</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
        <p>
          {SITE_NAME} sells eFootball coins and packs priced in BDT. When you
          place an order, you agree to pay the amount shown at checkout.
        </p>
        <p>
          Orders move forward after we receive and check your payment proof
          (TrxID / sender number). Until that check is done, the order stays
          pending.
        </p>
        <p>
          You must provide correct account details needed for delivery. Wrong
          details can delay or cancel the order.
        </p>
        <p>
          Stock and pack offers can change. If an item is unavailable after
          payment, we will contact you for a swap or refund.
        </p>
      </div>
    </div>
  );
}
