"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/cart/cart-provider";
import { useLocale } from "@/components/i18n/locale-provider";
import { PLATFORM_LABELS } from "@/lib/constants";
import { resolvePackTag } from "@/lib/shop/package-groups";
import { discountPercent, formatBdt, formatNumber } from "@/lib/utils";
import { cn } from "@/lib/utils";

type PackTag = {
  id?: string;
  key: string;
  label: string;
  useCoinArt?: boolean;
  sortOrder?: number;
};

type Variant = {
  id: string;
  name: string;
  platform: string;
  coinAmount: number | null;
  priceBdt: number;
  compareAtBdt: number | null;
  isAvailable: boolean;
  imageUrl?: string | null;
  shopTag?: PackTag | null;
};

function matchesPlatform(variant: Variant, platform: string) {
  if (platform === "ALL") return true;
  return variant.platform === platform || variant.platform === "ALL";
}

function packageLabel(variant: Variant) {
  if (variant.coinAmount != null) {
    return `${formatNumber(variant.coinAmount)} Coin`;
  }
  return variant.name;
}

function resolveInitial(
  variants: Variant[],
  initialPlatform?: string,
  initialVariantId?: string,
  showPlatformFilter?: boolean,
) {
  const platforms = Array.from(new Set(variants.map((v) => v.platform)));
  const multi = showPlatformFilter ?? platforms.length > 1;

  if (initialVariantId) {
    const match = variants.find((v) => v.id === initialVariantId);
    if (match) {
      return {
        platform: multi ? match.platform : (platforms[0] ?? "ALL"),
        variantId: match.id,
      };
    }
  }

  const fromQuery = initialPlatform?.toUpperCase();
  const platform =
    fromQuery && (fromQuery === "ALL" || platforms.includes(fromQuery))
      ? fromQuery
      : multi
        ? "ALL"
        : (platforms[0] ?? "ALL");

  const filtered = variants.filter((v) => matchesPlatform(v, platform));
  return {
    platform,
    variantId: filtered[0]?.id ?? variants[0]?.id ?? "",
  };
}

function StepHeading({
  step,
  title,
}: {
  step: number;
  title: string;
}) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-[var(--accent)] px-2 text-[13px] font-bold text-white">
        {step}
      </span>
      <h2 className="text-[15px] font-bold tracking-tight text-[var(--navy)]">
        {title}
      </h2>
    </div>
  );
}

export function PurchasePanel({
  productName,
  productSlug,
  imageUrl,
  productShopTag,
  variants,
  initialPlatform,
  initialVariantId,
  onVariantChange,
}: {
  productName: string;
  productSlug: string;
  imageUrl?: string | null;
  productShopTag?: PackTag | null;
  variants: Variant[];
  initialPlatform?: string;
  initialVariantId?: string;
  onVariantChange?: (variant: Variant) => void;
}) {
  const router = useRouter();
  const { href } = useLocale();
  const { addItem } = useCart();
  const [cartFeedback, setCartFeedback] = useState(false);

  const platforms = useMemo(() => {
    const set = new Set(variants.map((v) => v.platform));
    return Array.from(set);
  }, [variants]);

  const showPlatformFilter = platforms.length > 1;

  const boot = useMemo(
    () =>
      resolveInitial(
        variants,
        initialPlatform,
        initialVariantId,
        showPlatformFilter,
      ),
    [variants, initialPlatform, initialVariantId, showPlatformFilter],
  );

  const [platform, setPlatform] = useState(boot.platform);
  const [variantId, setVariantId] = useState(boot.variantId);

  useEffect(() => {
    const next = resolveInitial(
      variants,
      initialPlatform,
      initialVariantId,
      showPlatformFilter,
    );
    setPlatform(next.platform);
    setVariantId(next.variantId);
    const selectedVariant = variants.find((v) => v.id === next.variantId);
    if (selectedVariant) onVariantChange?.(selectedVariant);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync only when query/variants change
  }, [initialPlatform, initialVariantId, variants, showPlatformFilter]);

  const platformVariants = variants.filter((v) => matchesPlatform(v, platform));
  const selected =
    platformVariants.find((v) => v.id === variantId) ?? platformVariants[0];
  const discount = selected
    ? discountPercent(selected.priceBdt, selected.compareAtBdt)
    : null;
  const selectedImage = selected?.imageUrl || imageUrl;

  const sections = useMemo(() => {
    const buckets = new Map<
      string,
      { key: string; label: string; sortOrder: number; variants: Variant[] }
    >();

    for (const variant of platformVariants) {
      const tag = resolvePackTag({
        shopTag: variant.shopTag ?? productShopTag,
        coinAmount: variant.coinAmount,
        name: variant.name,
        productName,
      });
      const sortOrder = variant.shopTag?.sortOrder ?? productShopTag?.sortOrder ?? 999;
      const current = buckets.get(tag.key) ?? {
        key: tag.key,
        label: tag.label,
        sortOrder,
        variants: [],
      };
      current.variants.push(variant);
      buckets.set(tag.key, current);
    }

    return Array.from(buckets.values()).sort(
      (a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label),
    );
  }, [platformVariants, productShopTag, productName]);

  function selectVariant(id: string) {
    setVariantId(id);
    const next = variants.find((v) => v.id === id);
    if (next) onVariantChange?.(next);
  }

  function handlePlatform(next: string) {
    setPlatform(next);
    const nextVariants = variants.filter((v) => matchesPlatform(v, next));
    const keep =
      selected && nextVariants.some((v) => v.id === selected.id)
        ? selected.id
        : nextVariants[0]?.id;
    if (keep) selectVariant(keep);
  }

  function addToCart(openDrawer = true) {
    if (!selected || !selected.isAvailable) return;
    addItem(
      {
        variantId: selected.id,
        productSlug,
        productName,
        variantName: selected.name,
        platform: selected.platform,
        coinAmount: selected.coinAmount,
        priceBdt: selected.priceBdt,
        imageUrl: selectedImage,
        useCoinArt: !selectedImage && selected.coinAmount != null,
      },
      1,
      { openDrawer },
    );
    if (openDrawer) {
      setCartFeedback(true);
      window.setTimeout(() => setCartFeedback(false), 1200);
    }
  }

  function buyNow() {
    addToCart(false);
    router.push(href("/checkout"));
  }

  if (variants.length === 0 || !selected) {
    return (
      <div className="rounded-[16px] border border-[var(--border)] bg-white p-5 text-sm text-[var(--text-secondary)]">
        No packages are currently available for this product.
      </div>
    );
  }

  const filterOptions = showPlatformFilter
    ? ["ALL", ...platforms.filter((p) => p !== "ALL")]
    : [];

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.75fr)] lg:gap-5">
      <div className="space-y-4">
        <section className="rounded-[16px] border border-[var(--border)] bg-white p-4 shadow-[var(--shadow-soft)] sm:p-5">
          <StepHeading step={1} title="Select recharge" />

          {filterOptions.length > 0 ? (
            <div className="mb-3 flex flex-wrap gap-1.5">
              {filterOptions.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePlatform(p)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors",
                    platform === p
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--navy)]",
                  )}
                >
                  {PLATFORM_LABELS[p] ?? p}
                </button>
              ))}
            </div>
          ) : null}

          {sections.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--text-secondary)]">
              No packages for this platform. Choose All Platforms or another
              platform.
            </p>
          ) : (
            <div className="space-y-5">
              {sections.map((section) => (
                <div key={section.key}>
                  {sections.length > 1 ? (
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <h3 className="text-[13px] font-bold uppercase tracking-[0.08em] text-[var(--navy)]">
                        {section.label}
                      </h3>
                      <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                        {section.variants.length}
                      </span>
                    </div>
                  ) : null}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {section.variants.map((variant) => {
                      const active = variant.id === selected.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          disabled={!variant.isAvailable}
                          onClick={() => selectVariant(variant.id)}
                          className={cn(
                            "relative rounded-[12px] border bg-[var(--bg-primary)]/50 px-3 py-3 text-left transition-all",
                            active
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-[0_0_0_1px_var(--accent)]"
                              : "border-[var(--border)] hover:border-[var(--border-strong)]",
                            !variant.isAvailable &&
                              "cursor-not-allowed opacity-45",
                          )}
                        >
                          <span
                            className={cn(
                              "mb-2 inline-flex h-4 w-4 items-center justify-center rounded-full border",
                              active
                                ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                                : "border-[var(--border-strong)] bg-white",
                            )}
                          >
                            {active ? (
                              <Check className="h-2.5 w-2.5" strokeWidth={3} />
                            ) : null}
                          </span>
                          <p className="text-[13px] font-semibold leading-snug text-[var(--navy)]">
                            {packageLabel(variant)}
                          </p>
                          {variant.coinAmount != null &&
                          variant.name.trim().toLowerCase() !==
                            packageLabel(variant).toLowerCase() ? (
                            <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--text-muted)]">
                              {variant.name}
                            </p>
                          ) : null}
                          <p className="mt-2 text-[14px] font-bold text-[var(--accent)]">
                            {variant.priceBdt} TK
                          </p>
                          {variant.compareAtBdt &&
                          variant.compareAtBdt > variant.priceBdt ? (
                            <p className="text-[11px] text-[var(--text-muted)] line-through">
                              {variant.compareAtBdt} TK
                            </p>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-[16px] border border-[var(--border)] bg-white p-4 shadow-[var(--shadow-soft)] sm:p-5">
          <div className="mb-2 flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-[14px] font-bold text-[var(--navy)]">
              Rules & conditions
            </h3>
          </div>
          <ol className="list-decimal space-y-1.5 pl-4 text-[13px] leading-relaxed text-[var(--text-secondary)]">
            <li>Pay the exact amount to the active number shown after checkout.</li>
            <li>Submit Transaction ID for admin verification — not auto-paid.</li>
            <li>We never ask for your game / Konami password.</li>
            <li>Delivery starts after payment is verified (business hours).</li>
            <li>Mobile recharge is not accepted as payment.</li>
          </ol>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24">
        <section className="rounded-[16px] border border-[var(--border)] bg-white p-4 shadow-[var(--shadow-soft)] sm:p-5">
          <StepHeading step={2} title="Order details" />
          <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
            Next: email, WhatsApp, and delivery platform. No game passwords
            required.
          </p>
          <ul className="mt-3 space-y-1.5 text-[13px] text-[var(--text-secondary)]">
            <li>
              Selected:{" "}
              <span className="font-semibold text-[var(--navy)]">
                {packageLabel(selected)}
              </span>
            </li>
            <li>
              Platform:{" "}
              <span className="font-semibold text-[var(--navy)]">
                {PLATFORM_LABELS[selected.platform] ?? selected.platform}
              </span>
            </li>
            {discount ? (
              <li>
                Discount:{" "}
                <span className="font-semibold text-[var(--accent)]">
                  -{discount}%
                </span>
              </li>
            ) : null}
          </ul>
        </section>

        <section className="rounded-[16px] border border-[var(--border)] bg-white p-4 shadow-[var(--shadow-soft)] sm:p-5">
          <StepHeading step={3} title="Checkout" />
          <p className="text-[12px] text-[var(--text-muted)]">You need</p>
          <p className="mt-1 text-[1.75rem] font-bold tracking-tight text-[var(--navy)]">
            {selected.priceBdt}
            <span className="ml-1 text-base font-semibold text-[var(--accent)]">
              TK
            </span>
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <Button
              className="w-full"
              onClick={buyNow}
              disabled={!selected.isAvailable}
            >
              Purchase
            </Button>
            <Button
              className="w-full"
              variant="secondary"
              onClick={() => addToCart()}
              disabled={!selected.isAvailable}
            >
              {cartFeedback ? "Added" : "Add to cart"}
            </Button>
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-[var(--text-muted)]">
            Active payment methods from admin appear at checkout.
          </p>
        </section>
      </aside>
    </div>
  );
}
