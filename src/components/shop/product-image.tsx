"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type ProductImageProps = {
  src?: string | null;
  alt: string;
  className?: string;
  /** Fixed frame size variant */
  size?: "card" | "detail" | "thumb";
  fallback?: ReactNode;
};

const SIZE_CLASS = {
  thumb: "h-12 w-12",
  card: "h-44 w-full",
  detail: "h-[280px] w-full sm:h-[320px]",
} as const;

export function ProductImage({
  src,
  alt,
  className,
  size = "card",
  fallback,
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[12px] border border-[var(--border)] bg-[linear-gradient(165deg,#f7f9fb_0%,#eef2f6_55%,#e8edf3_100%)]",
        SIZE_CLASS[size],
        className,
      )}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src!}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-contain p-1"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center p-4 text-center">
          {fallback ?? (
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
              No image
            </span>
          )}
        </div>
      )}
    </div>
  );
}
