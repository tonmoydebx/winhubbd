"use client";

import Link from "next/link";
import { ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { QtyStepper } from "@/components/cart/qty-stepper";
import { useLocaleOptional } from "@/components/i18n/locale-provider";
import { CartItemVisual } from "@/components/shop/cart-item-visual";
import { buttonVariants } from "@/components/ui/button";
import { PLATFORM_LABELS } from "@/lib/constants";
import { localizePath } from "@/lib/i18n/path";
import { cn, formatBdt } from "@/lib/utils";

export function CartDrawer() {
  const {
    items,
    count,
    subtotal,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const localeCtx = useLocaleOptional();
  const href = localeCtx?.href ?? ((path: string) => localizePath(path, "en"));

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label="Close cart"
        className="absolute inset-0 bg-[var(--navy)]/35 backdrop-blur-[2px]"
        onClick={closeCart}
      />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl animate-in slide-in-from-right">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3.5 sm:px-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Cart
            </p>
            <h2 className="text-lg font-semibold text-[var(--navy)]">
              {count === 0
                ? "Empty"
                : `${count} item${count === 1 ? "" : "s"}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--border)] text-[var(--navy)]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
              <ShoppingBag className="h-5 w-5" />
            </span>
            <p className="text-sm text-[var(--text-secondary)]">
              Your cart is empty. Pick a package to continue.
            </p>
            <Link
              href={href("/game-top-up")}
              onClick={closeCart}
              className={cn(buttonVariants({ size: "sm" }), "mt-1")}
            >
              Browse packages
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
              {items.map((item) => (
                <li
                  key={item.variantId}
                  className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-primary)]/60 p-3"
                >
                  <div className="flex gap-3">
                    <CartItemVisual
                      variantId={item.variantId}
                      variantName={item.variantName}
                      coinAmount={item.coinAmount}
                      imageUrl={item.imageUrl}
                      useCoinArt={item.useCoinArt}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--navy)]">
                        {item.productName}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-[var(--text-muted)]">
                        {item.variantName} ·{" "}
                        {PLATFORM_LABELS[item.platform] ?? item.platform}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[var(--navy)]">
                        {formatBdt(item.priceBdt * item.quantity)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <QtyStepper
                      value={item.quantity}
                      onChange={(qty) => updateQuantity(item.variantId, qty)}
                    />
                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-red-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-[var(--border)] bg-white px-4 py-4 sm:px-5">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[12px] text-[var(--text-muted)]">Subtotal</p>
                  <p className="text-xl font-bold tracking-tight text-[var(--navy)]">
                    {formatBdt(subtotal)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-[12px] font-semibold text-[var(--text-muted)] hover:text-red-600"
                >
                  Clear cart
                </button>
              </div>
              <div className="mt-3 grid gap-2">
                <Link
                  href={href("/checkout")}
                  onClick={closeCart}
                  className={cn(buttonVariants(), "w-full")}
                >
                  Checkout
                </Link>
                <Link
                  href={href("/cart")}
                  onClick={closeCart}
                  className={cn(
                    buttonVariants({ variant: "secondary" }),
                    "w-full",
                  )}
                >
                  Edit full cart
                </Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
