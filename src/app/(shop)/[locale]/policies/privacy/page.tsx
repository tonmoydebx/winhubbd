import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/constants";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <div className="container-shell max-w-3xl py-12">
      <h1 className="text-3xl font-bold">Privacy policy</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
        <p>
          {SITE_NAME} keeps the details needed to finish your order: contact
          email, phone number, order items, payment proof, and any account
          details you submit for delivery.
        </p>
        <p>
          Payment gateway keys stay on the server and are not shown in the
          browser. Order records are used for delivery, support, and fraud
          checks.
        </p>
        <p>
          To update your contact details, open a Support request with your order
          number.
        </p>
      </div>
    </div>
  );
}
