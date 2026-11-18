"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type TrackResult = {
  orderNumber: string;
  status: string;
  totalBdt: number;
  createdAt: string;
  paymentStatus?: string;
};

export function TrackForm() {
  const searchParams = useSearchParams();
  const [result, setResult] = useState<TrackResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/orders/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNumber: String(form.get("orderNumber")),
        email: String(form.get("email")),
      }),
    });
    const data = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(data.error ?? "Order not found");
      return;
    }
    setResult(data);
  }

  return (
    <>
      <form onSubmit={onSubmit} className="surface mt-6 space-y-4 p-5">
        <div>
          <Label htmlFor="orderNumber">Order ID</Label>
          <Input
            id="orderNumber"
            name="orderNumber"
            required
            defaultValue={searchParams.get("order") ?? ""}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required className="mt-1.5" />
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <Button type="submit" disabled={loading}>
          {loading ? "Searching..." : "Track"}
        </Button>
      </form>

      {result && (
        <div className="surface mt-6 space-y-2 p-5 text-sm">
          <p>
            <span className="text-[var(--text-secondary)]">Order:</span>{" "}
            {result.orderNumber}
          </p>
          <p>
            <span className="text-[var(--text-secondary)]">Status:</span>{" "}
            {result.status}
          </p>
          <p>
            <span className="text-[var(--text-secondary)]">Payment:</span>{" "}
            {result.paymentStatus ?? "—"}
          </p>
          <p>
            <span className="text-[var(--text-secondary)]">Total:</span> ৳
            {result.totalBdt}
          </p>
          <Link
            href={`/orders/${result.orderNumber}`}
            className="inline-block text-[var(--accent)]"
          >
            View order details →
          </Link>
        </div>
      )}
    </>
  );
}
