import { Suspense } from "react";
import { TrackForm } from "./track-form";

export default function TrackOrderPage() {
  return (
    <div className="container-shell max-w-xl py-12">
      <h1 className="text-3xl font-bold">Track order</h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Enter your order ID and the email used at checkout.
      </p>
      <Suspense fallback={<div className="mt-6 text-[var(--text-secondary)]">Loading...</div>}>
        <TrackForm />
      </Suspense>
    </div>
  );
}
