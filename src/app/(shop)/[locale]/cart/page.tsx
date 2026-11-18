"use client";

import Link from "next/link";
import { useCart } from "@/components/cart/cart-provider";
import { QtyStepper } from "@/components/cart/qty-stepper";
import { useLocale } from "@/components/i18n/locale-provider";
import { buttonVariants } from "@/components/ui/button";
import { CartItemVisual } from "@/components/shop/cart-item-visual";
import { PLATFORM_LABELS } from "@/lib/constants";
import { cn, formatBdt } from "@/lib/utils";

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const { href } = useLocale();

  if (items.length === 0) {
    return (
      <div className="container-shell py-16 text-center">
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Cart</h1>
        <p className="mt-3 text-[var(--text-secondary)]">Your cart is empty.</p>
        <Link
          href={href("/game-top-up")}
          className={cn(buttonVariants(), "mt-6 inline-flex")}
        >
          Browse packages
        </Link>
      </div>
    );
  }

  return (
    <div className="container-shell py-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Cart</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Adjust quantities, then checkout.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={href("/game-top-up")}
            className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}
          >
            Continue shopping
          </Link>
          <button
            type="button"
            onClick={clearCart}
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
          >
            Clear cart
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.variantId}
              className="surface flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <CartItemVisual
                  variantId={item.variantId}
                  variantName={item.variantName}
                  coinAmount={item.coinAmount}
                  imageUrl={item.imageUrl}
                  useCoinArt={item.useCoinArt}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="font-medium text-[var(--text-primary)]">
                    {item.productName} · {item.variantName}
                  </p>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {PLATFORM_LABELS[item.platform] ?? item.platform} ·{" "}
                    {formatBdt(item.priceBdt)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <QtyStepper
                  value={item.quantity}
                  onChange={(qty) => updateQuantity(item.variantId, qty)}
                />
                <button
                  type="button"
                  onClick={() => removeItem(item.variantId)}
                  className="text-sm font-semibold text-red-500 hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="surface h-fit p-5">
          <p className="text-sm text-[var(--text-secondary)]">Subtotal</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--text-primary)]">
            {formatBdt(subtotal)}
          </p>
          <Link
            href={href("/checkout")}
            className={cn(buttonVariants(), "mt-5 flex w-full")}
          >
            Checkout
          </Link>
        </div>
      </div>
    </div>
  );
}
