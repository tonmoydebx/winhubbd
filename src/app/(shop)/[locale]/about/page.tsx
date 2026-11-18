import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "About us",
  description: `${SITE_NAME} — eFootball coin and pack shop in Bangladesh.`,
};

export default function AboutPage() {
  return (
    <div className="container-shell max-w-3xl py-12">
      <h1 className="text-3xl font-bold">About us</h1>
      <div className="mt-6 space-y-4 text-[var(--text-secondary)] leading-relaxed">
        <p>
          {SITE_NAME} is a small Bangladesh shop for eFootball coins and packs.
          You choose a pack, pay in BDT with bKash or Nagad, then track the
          order until it is completed.
        </p>
        <p>
          After payment is verified, we deliver using the account details you
          give at checkout.
        </p>
        <p>
          Need help? Use Support with your order number, or Track order with the
          email used at checkout.
        </p>
      </div>
    </div>
  );
}
