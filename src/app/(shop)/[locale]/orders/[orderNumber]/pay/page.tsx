"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/components/i18n/locale-provider";
import { cn, formatBdt } from "@/lib/utils";

type PayTarget = {
  method: string;
  label: string;
  value: string;
  multiline?: boolean;
  selected?: boolean;
};

type OrderPayInfo = {
  id: string;
  orderNumber: string;
  totalBdt: number;
  status: string;
  paymentMethod?: string;
  payTargets?: PayTarget[];
  availableMethods?: PayTarget[];
  canChangeMethod?: boolean;
};

export default function OrderPayPage() {
  const params = useParams<{ orderNumber: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { href } = useLocale();
  const token = searchParams.get("token")?.trim() ?? "";
  const [info, setInfo] = useState<OrderPayInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [pickingMethod, setPickingMethod] = useState(false);

  const loadOrder = useCallback(async () => {
    const orderNumber = params.orderNumber;
    if (!orderNumber) return;
    const qs = token ? `?token=${encodeURIComponent(token)}` : "";
    const response = await fetch(
      `/api/orders/${encodeURIComponent(orderNumber)}${qs}`,
    );
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Unable to load order");
      return;
    }
    setInfo(data);
    setError(null);
  }, [params.orderNumber, token]);

  useEffect(() => {
    loadOrder().catch(() => setError("Failed to load order"));
  }, [loadOrder]);

  async function switchMethod(method: string) {
    if (!info || method === info.paymentMethod) {
      setPickingMethod(false);
      return;
    }
    setSwitching(true);
    setError(null);
    try {
      const response = await fetch("/api/payments/method", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: info.id,
          paymentMethod: method,
          trackingToken: token || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Could not change payment method");
        return;
      }
      await loadOrder();
      setPickingMethod(false);
    } catch {
      setError("Network error while changing method");
    } finally {
      setSwitching(false);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!info) return;
    setLoading(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const senderNumber = String(form.get("senderNumber"));
    const transactionId = String(form.get("transactionId"));
    const manualNote = String(form.get("manualNote") || "");

    const response = await fetch("/api/payments/manual", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: info.id,
        senderNumber,
        transactionId,
        manualNote,
        trackingToken: token || undefined,
      }),
    });
    const data = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(data.error ?? "Submission failed");
      return;
    }

    if (typeof data.whatsappUrl === "string" && data.whatsappUrl) {
      window.open(data.whatsappUrl, "_blank", "noopener,noreferrer");
    }

    const nextToken = token ? `?token=${encodeURIComponent(token)}` : "";
    router.push(href(`/orders/${info.orderNumber}${nextToken}`));
    router.refresh();
  }

  if (!info && !error) {
    return (
      <div className="container-shell py-16 text-[var(--text-secondary)]">
        Loading payment instructions...
      </div>
    );
  }

  const targets = info?.payTargets ?? [];
  const available = info?.availableMethods ?? [];
  const currentLabel =
    available.find((m) => m.selected)?.label ??
    targets[0]?.label ??
    "payment";
  const orderHref = info
    ? href(
        `/orders/${info.orderNumber}${token ? `?token=${encodeURIComponent(token)}` : ""}`,
      )
    : href("/track-order");

  return (
    <div className="container-shell max-w-2xl py-10 md:py-14">
      <Link
        href={orderHref}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--navy)] hover:text-[var(--accent)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to order
      </Link>

      <h1 className="mt-4 text-3xl font-bold">Submit payment proof</h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Order {params.orderNumber}. After transfer, submit your Transaction ID
        for admin verification. This does not auto-mark payment as successful.
      </p>

      {info && (
        <div className="surface mt-6 space-y-3 p-5 text-sm text-[var(--text-secondary)]">
          <p>
            Amount due:{" "}
            <span className="font-semibold text-[var(--accent)]">
              {formatBdt(info.totalBdt)}
            </span>
          </p>

          {pickingMethod ? (
            <div className="space-y-2">
              <p className="font-semibold text-[var(--navy)]">
                Choose a payment method
              </p>
              {available.map((method) => (
                <button
                  key={method.method}
                  type="button"
                  disabled={switching}
                  onClick={() => switchMethod(method.method)}
                  className={cn(
                    "flex w-full flex-col rounded-[10px] border px-3 py-3 text-left transition-colors",
                    method.selected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] hover:border-[var(--accent)]",
                  )}
                >
                  <span className="text-sm font-semibold text-[var(--navy)]">
                    {method.label}
                    {method.selected ? " · current" : ""}
                  </span>
                  {method.multiline ? (
                    <span className="mt-1 whitespace-pre-wrap text-[12px] text-[var(--text-secondary)]">
                      {method.value}
                    </span>
                  ) : (
                    <span className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                      Pay to {method.value}
                    </span>
                  )}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPickingMethod(false)}
                className="text-[12px] font-semibold text-[var(--text-muted)] hover:text-[var(--navy)]"
              >
                Cancel
              </button>
            </div>
          ) : targets.length === 0 ? (
            <div className="space-y-2">
              <p className="text-amber-800">
                No active payment method is available for this order.
              </p>
              {available.length > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setPickingMethod(true)}
                >
                  Choose another method
                </Button>
              ) : null}
            </div>
          ) : (
            <>
              {targets.map((target) =>
                target.multiline ? (
                  <div key={target.method}>
                    <p className="font-semibold text-[var(--navy)]">
                      {target.label}
                    </p>
                    <pre className="mt-1 whitespace-pre-wrap text-[var(--text-primary)]">
                      {target.value}
                    </pre>
                  </div>
                ) : (
                  <p key={target.method}>
                    <span className="font-semibold text-[var(--navy)]">
                      {target.label}:
                    </span>{" "}
                    {target.value}
                  </p>
                ),
              )}
              {info.canChangeMethod ? (
                <button
                  type="button"
                  onClick={() => setPickingMethod(true)}
                  className="text-[13px] font-semibold text-[var(--accent)] hover:underline"
                >
                  Change payment method
                </button>
              ) : null}
            </>
          )}
        </div>
      )}

      <form onSubmit={onSubmit} className="surface mt-6 space-y-4 p-5">
        <p className="text-[13px] text-[var(--text-secondary)]">
          Paying with <span className="font-semibold text-[var(--navy)]">{currentLabel}</span>
          . Send the amount, then enter your proof below.
        </p>
        <div>
          <Label htmlFor="senderNumber">Sender number</Label>
          <Input
            id="senderNumber"
            name="senderNumber"
            required
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="transactionId">Transaction ID</Label>
          <Input
            id="transactionId"
            name="transactionId"
            required
            minLength={5}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="manualNote">Note (optional)</Label>
          <Textarea id="manualNote" name="manualNote" className="mt-1.5" />
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <p className="text-[12px] text-[var(--text-muted)]">
          Your payment details stay private in the admin panel. WhatsApp only
          sends a short alert with no order or personal data.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            disabled={loading || switching || !info || targets.length === 0}
          >
            {loading ? "Submitting..." : "Submit for verification"}
          </Button>
          {info?.canChangeMethod ? (
            <button
              type="button"
              disabled={switching}
              onClick={() => setPickingMethod(true)}
              className={cn(buttonVariants({ variant: "secondary" }))}
            >
              {switching ? "Switching..." : "Change method"}
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
