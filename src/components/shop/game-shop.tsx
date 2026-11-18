"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EfootballCoinArt } from "@/components/shop/efootball-coin-art";
import { ProductImage } from "@/components/shop/product-image";
import { useCart } from "@/components/cart/cart-provider";
import { useLocale } from "@/components/i18n/locale-provider";
import { PLATFORM_LABELS } from "@/lib/constants";
import {
  countByPackTag,
  filterShopPackages,
  type ShopPackage,
  type ShopTagFilter,
} from "@/lib/shop/package-groups";
import type { ShopTagOption } from "@/lib/shop/shop-tags";
import { cn, formatBdt, formatNumber } from "@/lib/utils";

const PLATFORM_OPTIONS = ["ANDROID", "IOS"] as const;

function packageTitle(item: ShopPackage, coinsLabel: string) {
  if (item.coinAmount != null) {
    return `${formatNumber(item.coinAmount)} ${coinsLabel}`;
  }
  return item.name;
}

function packImage(item: ShopPackage) {
  return item.imageUrl || item.productImageUrl;
}

function isCoinPack(item: ShopPackage) {
  return item.useCoinArt;
}

function PackageVisual({
  item,
  size = "md",
  className,
  coinsLabel,
}: {
  item: ShopPackage;
  size?: "sm" | "md" | "lg";
  className?: string;
  coinsLabel: string;
}) {
  if (isCoinPack(item)) {
    return (
      <EfootballCoinArt
        size={size}
        artId={`coin-${item.id}-${size}`}
        label={
          item.coinAmount != null
            ? `${formatNumber(item.coinAmount)} ${coinsLabel}`
            : coinsLabel
        }
        className={className}
      />
    );
  }

  return (
    <ProductImage
      src={packImage(item)}
      alt={packageTitle(item, coinsLabel)}
      size={size === "sm" ? "thumb" : "card"}
      className={cn(
        "!h-full !w-full rounded-none border-0",
        className,
      )}
    />
  );
}

export function GameShop({
  packages,
  tags,
  title,
  subtitle,
  id = "game-shop",
}: {
  packages: ShopPackage[];
  tags: ShopTagOption[];
  title?: string;
  subtitle?: string;
  id?: string;
}) {
  const router = useRouter();
  const { addItem } = useCart();
  const { dict, href } = useLocale();
  const shop = dict.shop;
  const resolvedTitle = title ?? shop.defaultTitle;
  const resolvedSubtitle = subtitle ?? shop.defaultSubtitle;
  const [platform, setPlatform] = useState<string>("ANDROID");
  const [tag, setTag] = useState<ShopTagFilter>("ALL");
  const [cartFeedback, setCartFeedback] = useState(false);

  const tagKeys = useMemo(() => tags.map((t) => t.key), [tags]);
  const tagLabelByKey = useMemo(
    () => Object.fromEntries(tags.map((t) => [t.key, t.label])),
    [tags],
  );

  const platformItems = useMemo(
    () => filterShopPackages(packages, platform, "ALL"),
    [packages, platform],
  );
  const tagCounts = useMemo(
    () => countByPackTag(platformItems, tagKeys),
    [platformItems, tagKeys],
  );
  const visible = useMemo(
    () => filterShopPackages(packages, platform, tag),
    [packages, platform, tag],
  );

  // Start with nothing selected — user picks the package they want.
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = useMemo(() => {
    if (!selectedId) return null;
    return visible.find((p) => p.id === selectedId) ?? null;
  }, [visible, selectedId]);

  function selectPackage(id: string) {
    setSelectedId(id);
  }

  function handlePlatform(next: string) {
    setPlatform(next);
    const nextVisible = filterShopPackages(packages, next, tag);
    // Keep current pick only if it still exists in the new list.
    setSelectedId((current) =>
      current && nextVisible.some((p) => p.id === current) ? current : null,
    );
  }

  function handleTag(next: ShopTagFilter) {
    setTag(next);
    const nextVisible = filterShopPackages(packages, platform, next);
    setSelectedId((current) =>
      current && nextVisible.some((p) => p.id === current) ? current : null,
    );
  }

  function addToCart(openDrawer = true) {
    if (!selected || !selected.isAvailable) return;
    addItem(
      {
        variantId: selected.id,
        productSlug: selected.productSlug,
        productName: selected.productName,
        variantName: selected.name,
        platform: selected.platform,
        coinAmount: selected.coinAmount,
        priceBdt: selected.priceBdt,
        imageUrl: packImage(selected),
        useCoinArt: selected.useCoinArt,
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

  if (packages.length === 0) {
    return (
      <section id={id} className="container-shell py-10 sm:py-14">
        <div className="surface p-6 text-sm text-[var(--text-secondary)]">
          No available packages yet. Add an active product with packages in
          admin.
        </div>
      </section>
    );
  }

  return (
    <section
      id={id}
      className="scroll-mt-24 border-y border-[var(--border)] bg-[var(--bg-primary)] py-8 sm:py-12"
    >
      <div className="container-shell">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow mb-2">{shop.matchday}</p>
            <h2 className="section-title">{resolvedTitle}</h2>
            <p className="section-copy">{resolvedSubtitle}</p>
          </div>
          <div>
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
              {shop.platform}
            </p>
            <div className="inline-flex rounded-[10px] border border-[var(--border)] bg-[var(--bg-primary)] p-1">
              {PLATFORM_OPTIONS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePlatform(p)}
                  className={cn(
                    "rounded-[8px] px-4 py-2 text-[13px] font-semibold transition-colors",
                    platform === p
                      ? "bg-[var(--accent)] text-white shadow-sm"
                      : "text-[var(--text-secondary)] hover:text-[var(--navy)]",
                  )}
                >
                  {PLATFORM_LABELS[p] ?? p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
            {shop.tag}
          </p>
          <div className="flex flex-wrap gap-2">
            <TagChip
              active={tag === "ALL"}
              label={shop.all}
              count={platformItems.length}
              onClick={() => handleTag("ALL")}
            />
            {tags.map((shopTag) => (
              <TagChip
                key={shopTag.key}
                active={tag === shopTag.key}
                label={shopTag.label}
                count={tagCounts[shopTag.key] ?? 0}
                onClick={() => handleTag(shopTag.key)}
              />
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="mt-8 text-sm text-[var(--text-secondary)]">
            {shop.empty.replace(
              "{platform}",
              PLATFORM_LABELS[platform] ?? platform,
            )}
          </p>
        ) : (
          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.75fr)] lg:gap-8">
            <div>
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h3 className="text-[15px] font-bold tracking-tight text-[var(--navy)]">
                  {tag === "ALL"
                    ? shop.allPackages
                    : tagLabelByKey[tag] ?? tag}
                </h3>
                <span className="text-[12px] font-semibold text-[var(--text-muted)]">
                  {visible.length}{" "}
                  {visible.length === 1 ? shop.option : shop.options}
                </span>
              </div>

              <div
                className="grid gap-3 sm:grid-cols-2"
                role="listbox"
                aria-label={shop.selectedPackage}
                aria-activedescendant={
                  selectedId ? `pkg-option-${selectedId}` : undefined
                }
              >
                {visible.map((item) => (
                  <PackageCard
                    key={item.id}
                    item={item}
                    active={item.id === selectedId}
                    onSelect={() => selectPackage(item.id)}
                    coinsLabel={shop.coins}
                    availableLabel={shop.available}
                    unavailableLabel={shop.unavailable}
                    selectedLabel={shop.selected}
                  />
                ))}
              </div>
            </div>

            <aside className="lg:sticky lg:top-24">
              <div className="surface p-4 sm:p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  {shop.selectedPackage}
                </p>
                {selected ? (
                  <>
                    <div className="mt-3 flex gap-3">
                      <div
                        className={cn(
                          "relative shrink-0 overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--bg-primary)]",
                          isCoinPack(selected) ? "h-20 w-20" : "h-20 w-16",
                        )}
                      >
                        <PackageVisual
                          item={selected}
                          size="sm"
                          coinsLabel={shop.coins}
                          className="absolute inset-0 rounded-[10px]"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-[var(--navy)]">
                          {packageTitle(selected, shop.coins)}
                        </p>
                        <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                          {selected.productName}
                        </p>
                        <p className="mt-1 text-[12px] font-medium text-[var(--text-muted)]">
                          {selected.packTagLabel} · {shop.shoppingAs}{" "}
                          {PLATFORM_LABELS[platform] ?? platform}
                        </p>
                      </div>
                    </div>
                    <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--text-muted)]">
                      {shop.price}
                    </p>
                    <p className="text-2xl font-bold text-[var(--navy)]">
                      {formatBdt(selected.priceBdt)}
                      {selected.compareAtBdt &&
                      selected.compareAtBdt > selected.priceBdt ? (
                        <span className="ml-2 text-sm font-medium text-[var(--text-muted)] line-through">
                          {formatBdt(selected.compareAtBdt)}
                        </span>
                      ) : null}
                    </p>
                    <div className="mt-4 flex flex-col gap-2">
                      <Button
                        className="w-full"
                        onClick={buyNow}
                        disabled={!selected.isAvailable}
                      >
                        {shop.purchase}
                      </Button>
                      <Button
                        className="w-full"
                        variant="secondary"
                        onClick={() => addToCart()}
                        disabled={!selected.isAvailable}
                      >
                        {cartFeedback ? shop.added : shop.addToCart}
                      </Button>
                    </div>
                    <Link
                      href={href(
                        `/${selected.productSlug}?platform=${selected.platform.toLowerCase()}&variant=${selected.id}`,
                      )}
                      className="mt-3 inline-flex text-[13px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      {shop.viewDetails} →
                    </Link>
                  </>
                ) : (
                  <p className="mt-3 text-sm text-[var(--text-secondary)]">
                    {shop.choosePackage}
                  </p>
                )}
              </div>

              <div className="mt-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-3 text-[12px] leading-relaxed text-[var(--text-secondary)]">
                {shop.trustNote}
              </div>
            </aside>
          </div>
        )}

        {selected ? (
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-white/95 p-3 shadow-[0_-8px_24px_rgba(20,32,51,0.08)] backdrop-blur lg:hidden">
            <div className="mx-auto flex max-w-lg items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-[var(--navy)]">
                  {packageTitle(selected, shop.coins)}
                </p>
                <p className="text-[13px] font-bold text-[var(--accent)]">
                  {formatBdt(selected.priceBdt)}
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => addToCart()}
                disabled={!selected.isAvailable}
              >
                {cartFeedback ? shop.added : shop.cart}
              </Button>
              <Button
                size="sm"
                onClick={buyNow}
                disabled={!selected.isAvailable}
              >
                {shop.buy}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function TagChip({
  active,
  label,
  count,
  onClick,
}: {
  active: boolean;
  label: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 rounded-[10px] border px-3.5 py-2 text-[13px] font-semibold transition-colors",
        active
          ? "border-[var(--accent)] bg-[var(--accent)] text-white shadow-sm"
          : "border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]/40 hover:text-[var(--navy)]",
      )}
    >
      {label}
      <span
        className={cn(
          "rounded-md px-1.5 py-0.5 text-[11px] font-bold",
          active ? "bg-white/20 text-white" : "bg-white text-[var(--text-muted)]",
        )}
      >
        {count}
      </span>
    </button>
  );
}

function PackageCard({
  item,
  active,
  onSelect,
  coinsLabel,
  availableLabel,
  unavailableLabel,
  selectedLabel,
}: {
  item: ShopPackage;
  active: boolean;
  onSelect: () => void;
  coinsLabel: string;
  availableLabel: string;
  unavailableLabel: string;
  selectedLabel: string;
}) {
  const title = packageTitle(item, coinsLabel);

  return (
    <button
      id={`pkg-option-${item.id}`}
      type="button"
      role="option"
      aria-selected={active}
      aria-label={`${item.packTagLabel} · ${title} · ${formatBdt(item.priceBdt)}`}
      onClick={onSelect}
      className={cn(
        "group relative z-0 block w-full cursor-pointer overflow-hidden rounded-[12px] border-2 bg-white text-left shadow-[var(--shadow-soft)] transition-[border-color,box-shadow,transform] duration-200",
        active
          ? "z-[1] border-[#f97316] shadow-[0_10px_28px_rgba(249,115,22,0.18)]"
          : "border-[var(--border)] hover:-translate-y-0.5 hover:border-[#f97316] hover:shadow-[0_10px_24px_rgba(249,115,22,0.12)]",
      )}
    >
      <div
        className={cn(
          "pointer-events-none relative w-full overflow-hidden bg-[linear-gradient(165deg,#f7f9fb_0%,#eef2f6_55%,#e8edf3_100%)]",
          isCoinPack(item) ? "h-40" : "aspect-[3/4] max-h-[220px]",
        )}
      >
        <PackageVisual
          item={item}
          size="md"
          coinsLabel={coinsLabel}
          className="absolute inset-0"
        />
        <span className="absolute left-2.5 top-2.5 rounded-md bg-[var(--navy)]/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
          {item.packTagLabel}
        </span>
        {active ? (
          <span className="absolute right-2.5 top-2.5 rounded-md border border-[#f97316]/35 bg-[#fff7ed] px-2 py-0.5 text-[10px] font-bold text-[#ea580c]">
            {selectedLabel}
          </span>
        ) : null}
        <span
          className={cn(
            "absolute inset-x-0 bottom-0 h-1 origin-left bg-[#f97316] transition-transform duration-200",
            active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
          )}
        />
      </div>
      <div
        className={cn(
          "pointer-events-none p-3.5 transition-colors duration-200",
          active ? "bg-[#fff7ed]/55" : "group-hover:bg-[#fff7ed]/35",
        )}
      >
        <div className="mb-1.5 flex flex-wrap gap-1.5">
          <Badge>{PLATFORM_LABELS[item.platform] ?? item.platform}</Badge>
          {item.isAvailable ? (
            <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">
              {availableLabel}
            </Badge>
          ) : (
            <Badge className="border-red-200 bg-red-50 text-red-700">
              {unavailableLabel}
            </Badge>
          )}
        </div>
        <span className="block text-[14px] font-semibold text-[var(--navy)]">
          {title}
        </span>
        <span className="mt-0.5 block text-[12px] text-[var(--text-secondary)]">
          {item.productName}
        </span>
        <span
          className={cn(
            "mt-2 block text-[15px] font-bold transition-colors duration-200",
            active
              ? "text-[#ea580c]"
              : "text-[var(--navy)] group-hover:text-[#ea580c]",
          )}
        >
          {formatBdt(item.priceBdt)}
        </span>
      </div>
    </button>
  );
}
