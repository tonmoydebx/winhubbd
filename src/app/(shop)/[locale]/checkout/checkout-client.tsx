"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { useLocale } from "@/components/i18n/locale-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CartItemVisual } from "@/components/shop/cart-item-visual";
import { PLATFORM_LABELS } from "@/lib/constants";
import type { PaymentProviderStatus } from "@/lib/payments";
import { cn, formatBdt } from "@/lib/utils";

const STEPS = ["Details", "Payment"] as const;

export function CheckoutClient({
  paymentMethods,
}: {
  paymentMethods: PaymentProviderStatus[];
}) {
  const router = useRouter();
  const { href } = useLocale();
  const { items, subtotal, clearCart } = useCart();
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const defaultMethod = paymentMethods[0]?.method ?? "MANUAL_BKASH";
  const [form, setForm] = useState({
    contactEmail: "",
    contactPhone: "",
    deliveryPlatform: "ANDROID",
    customerNote: "",
    couponCode: "",
    paymentMethod: defaultMethod,
  });

  const platforms = useMemo(() => {
    const set = new Set(
      items.map((i) => i.platform).filter((p) => p !== "ALL"),
    );
    return Array.from(set);
  }, [items]);

  const backProduct = items[0]
    ? {
        slug: items[0].productSlug,
        name: items[0].productName,
        href: href(
          `/${items[0].productSlug}?platform=${items[0].platform.toLowerCase()}&variant=${items[0].variantId}`,
        ),
      }
    : null;

  if (items.length === 0) {
    return (
      <div className="container-shell py-16 text-center">
        <h1 className="text-3xl font-bold">Checkout</h1>
        <p className="mt-3 text-[var(--text-secondary)]">
          Add a package before checking out.
        </p>
        <Link
          href={href("/game-top-up")}
          className={cn(buttonVariants(), "mt-6 inline-flex")}
        >
          Browse packages
        </Link>
      </div>
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (step < 2) {
      setStep(2);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          couponCode: form.couponCode || undefined,
          customerNote: form.customerNote || undefined,
          items: items.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Checkout failed");
        return;
      }
      clearCart();
      router.push(
        data.next
          ? href(String(data.next))
          : href(`/orders/${data.orderNumber}`),
      );
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-shell py-10 md:py-14">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {backProduct ? (
          <Link
            href={backProduct.href}
            className="inline-flex items-center gap-1.5 font-semibold text-[var(--navy)] hover:text-[var(--accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {backProduct.name}
          </Link>
        ) : (
          <Link
            href={href("/game-top-up")}
            className="inline-flex items-center gap-1.5 font-semibold text-[var(--navy)] hover:text-[var(--accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to shop
          </Link>
        )}
        <span className="text-[var(--text-muted)]">·</span>
        <Link
          href={href("/game-top-up")}
          className="text-[var(--text-secondary)] hover:text-[var(--accent)]"
        >
          Browse packages
        </Link>
      </div>

      <h1 className="mt-4 text-3xl font-bold text-[var(--text-primary)]">
        Checkout
      </h1>
      <p className="mt-1 text-sm text-[var(--text-secondary)]">
        Contact details, then payment — you can go back to the product anytime.
      </p>

      <div className="mt-6 flex flex-wrap gap-2 text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)]">
        {STEPS.map((label, index) => (
          <span
            key={label}
            className={`rounded-md border px-3 py-1 ${
              step === index + 1
                ? "border-[var(--accent)] text-[var(--accent)]"
                : "border-[var(--border)]"
            }`}
          >
            {index + 1}. {label}
          </span>
        ))}
      </div>

      <form
        onSubmit={onSubmit}
        className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]"
      >
        <div className="space-y-6">
          {step === 1 && (
            <div className="surface space-y-4 p-5">
              <h2 className="font-semibold">Your details</h2>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={form.contactEmail}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, contactEmail: e.target.value }))
                  }
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone / WhatsApp</Label>
                <Input
                  id="phone"
                  required
                  value={form.contactPhone}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, contactPhone: e.target.value }))
                  }
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="platform">Delivery platform</Label>
                <select
                  id="platform"
                  className="mt-1.5 flex h-11 w-full rounded-md border border-[var(--border)] bg-[var(--bg-secondary)] px-3 text-sm"
                  value={form.deliveryPlatform}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      deliveryPlatform: e.target.value,
                    }))
                  }
                >
                  {(platforms.length
                    ? platforms
                    : ["ANDROID", "IOS", "STEAM"]
                  ).map((platform) => (
                    <option key={platform} value={platform}>
                      {PLATFORM_LABELS[platform] ?? platform}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="note">Order note (optional)</Label>
                <Textarea
                  id="note"
                  value={form.customerNote}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, customerNote: e.target.value }))
                  }
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="coupon">Coupon code (optional)</Label>
                <Input
                  id="coupon"
                  value={form.couponCode}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, couponCode: e.target.value }))
                  }
                  className="mt-1.5"
                />
              </div>
              <Button type="submit">Continue to payment</Button>
            </div>
          )}

          {step === 2 && (
            <div className="surface space-y-4 p-5">
              <h2 className="font-semibold">Payment method</h2>
              {paymentMethods.length === 0 ? (
                <p className="text-sm text-amber-800">
                  No payment methods are active. Contact support or try again
                  later.
                </p>
              ) : (
                <div className="space-y-2">
                  {paymentMethods.map((option) => (
                    <label
                      key={option.method}
                      className={`flex cursor-pointer gap-3 rounded-md border p-3 ${
                        form.paymentMethod === option.method
                          ? "border-[var(--accent)]"
                          : "border-[var(--border)]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={option.method}
                        checked={form.paymentMethod === option.method}
                        onChange={() =>
                          setForm((f) => ({
                            ...f,
                            paymentMethod: option.method,
                          }))
                        }
                      />
                      <span>
                        <span className="block text-sm font-medium">
                          {option.label}
                        </span>
                        <span className="text-xs text-[var(--text-secondary)]">
                          {option.description}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
              {error ? (
                <p className="text-sm text-red-400" role="alert">
                  {error}
                </p>
              ) : null}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setStep(1)}
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  disabled={loading || paymentMethods.length === 0}
                >
                  {loading ? "Placing order..." : "Place order"}
                </Button>
              </div>
            </div>
          )}
        </div>

        <aside className="surface h-fit p-5">
          <h2 className="font-semibold">Order summary</h2>
          <ul className="mt-4 space-y-3">
            {items.map((item) => (
              <li
                key={item.variantId}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <CartItemVisual
                    variantId={item.variantId}
                    variantName={item.variantName}
                    coinAmount={item.coinAmount}
                    imageUrl={item.imageUrl}
                    useCoinArt={item.useCoinArt}
                  />
                  <span className="min-w-0">
                    <span className="block font-medium text-[var(--navy)]">
                      {item.productName}
                    </span>
                    <span className="text-[var(--text-secondary)]">
                      {item.variantName} × {item.quantity}
                    </span>
                  </span>
                </div>
                <span className="shrink-0 font-semibold">
                  {formatBdt(item.priceBdt * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-[var(--border)] pt-4">
            <p className="text-sm text-[var(--text-secondary)]">Subtotal</p>
            <p className="text-2xl font-semibold">{formatBdt(subtotal)}</p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              Final total uses live catalog prices and any valid coupon.
            </p>
            {backProduct ? (
              <Link
                href={backProduct.href}
                className={cn(
                  buttonVariants({ variant: "secondary", size: "sm" }),
                  "mt-4 w-full",
                )}
              >
                Change package
              </Link>
            ) : null}
          </div>
        </aside>
      </form>
    </div>
  );
}
