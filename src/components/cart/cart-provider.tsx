"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";

export type CartItem = {
  variantId: string;
  productSlug: string;
  productName: string;
  variantName: string;
  platform: string;
  coinAmount: number | null;
  priceBdt: number;
  quantity: number;
  imageUrl?: string | null;
  /** When true, cart/checkout render animated coin art instead of a photo. */
  useCoinArt?: boolean;
};

type AddOptions = {
  /** Open the cart drawer after add (default true). */
  openDrawer?: boolean;
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (
    item: Omit<CartItem, "quantity">,
    quantity?: number,
    options?: AddOptions,
  ) => void;
  removeItem: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;
  isPending: boolean;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "winhubbd-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce(
      (sum, item) => sum + item.priceBdt * item.quantity,
      0,
    );

    return {
      items,
      count,
      subtotal,
      isOpen,
      openCart,
      closeCart,
      isPending,
      addItem: (item, quantity = 1, options) => {
        startTransition(() => {
          setItems((prev) => {
            const existing = prev.find((p) => p.variantId === item.variantId);
            if (existing) {
              return prev.map((p) =>
                p.variantId === item.variantId
                  ? {
                      ...item,
                      quantity: Math.min(10, p.quantity + quantity),
                    }
                  : p,
              );
            }
            return [...prev, { ...item, quantity }];
          });
        });
        if (options?.openDrawer !== false) setIsOpen(true);
      },
      removeItem: (variantId) => {
        startTransition(() => {
          setItems((prev) => prev.filter((p) => p.variantId !== variantId));
        });
      },
      updateQuantity: (variantId, quantity) => {
        startTransition(() => {
          setItems((prev) =>
            prev
              .map((p) =>
                p.variantId === variantId
                  ? { ...p, quantity: Math.max(1, Math.min(10, quantity)) }
                  : p,
              )
              .filter((p) => p.quantity > 0),
          );
        });
      },
      clearCart: () => {
        startTransition(() => setItems([]));
        setIsOpen(false);
      },
    };
  }, [items, isPending, isOpen, openCart, closeCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
