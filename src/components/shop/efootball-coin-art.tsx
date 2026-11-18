"use client";

import { cn } from "@/lib/utils";

type EfootballCoinArtProps = {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  label?: string;
  plain?: boolean;
  /** Stable id prefix for SVG gradients (avoids hydration mismatch). */
  artId?: string;
};

const SIZE = {
  sm: {
    cluster: "h-[58px] w-[72px]",
    coin: "h-[40px] w-[38px]",
    back: "left-[17px] top-0",
    left: "left-0 top-[14px]",
    right: "right-0 top-[14px]",
    showLabel: false,
  },
  md: {
    cluster: "h-[112px] w-[140px]",
    coin: "h-[84px] w-[78px]",
    back: "left-[31px] top-0",
    left: "left-1 top-7",
    right: "right-1 top-7",
    showLabel: true,
  },
  lg: {
    cluster: "h-[136px] w-[170px]",
    coin: "h-[100px] w-[94px]",
    back: "left-[38px] top-0",
    left: "left-1 top-8",
    right: "right-1 top-8",
    showLabel: true,
  },
  xl: {
    cluster: "h-[190px] w-[240px]",
    coin: "h-[140px] w-[130px]",
    back: "left-[55px] top-0",
    left: "left-2 top-11",
    right: "right-2 top-11",
    showLabel: true,
  },
} as const;

/**
 * Original gold coin art for Coin-tagged packages.
 * Three-coin cluster with staggered float + shine at every size.
 */
export function EfootballCoinArt({
  className,
  size = "md",
  label = "Coins",
  plain = false,
  artId = "efcoin",
}: EfootballCoinArtProps) {
  const uid = artId.replace(/[^a-zA-Z0-9_-]/g, "") || "efcoin";
  const s = SIZE[size];

  return (
    <div
      className={cn(
        "ef-coin-stage relative flex h-full w-full items-center justify-center overflow-hidden",
        plain && "ef-coin-stage-plain",
        className,
      )}
      aria-hidden
    >
      <span className="ef-coin-glow pointer-events-none absolute inset-[22%_26%] rounded-full" />

      <div className={cn("ef-coin-cluster relative shrink-0", s.cluster)}>
        <span
          className={cn("ef-coin ef-coin-back absolute z-[1]", s.coin, s.back)}
          style={{ animationDelay: "0ms" }}
        >
          <CoinSvg id={`${uid}-b`} />
        </span>
        <span
          className={cn("ef-coin ef-coin-left absolute z-[2]", s.coin, s.left)}
          style={{ animationDelay: "400ms" }}
        >
          <CoinSvg id={`${uid}-l`} />
        </span>
        <span
          className={cn("ef-coin ef-coin-right absolute z-[3]", s.coin, s.right)}
          style={{ animationDelay: "800ms" }}
        >
          <CoinSvg id={`${uid}-r`} />
        </span>
      </div>

      {s.showLabel ? (
        <span className="pointer-events-none absolute inset-x-0 bottom-2 z-10 block text-center text-[10px] font-bold uppercase tracking-[0.14em] text-[#c8f06a] sm:bottom-2.5 sm:text-[11px]">
          {label}
        </span>
      ) : null}
    </div>
  );
}

function CoinSvg({ id }: { id: string }) {
  const face = `${id}-face`;
  const rim = `${id}-rim`;
  const sheen = `${id}-sheen`;

  return (
    <svg
      viewBox="0 0 120 128"
      className="block h-full w-full"
      xmlns="http://www.w3.org/2000/svg"
      focusable="false"
    >
      <defs>
        <linearGradient id={rim} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe566" />
          <stop offset="45%" stopColor="#c99212" />
          <stop offset="100%" stopColor="#7a5610" />
        </linearGradient>
        <linearGradient id={face} x1="0.15" y1="0.1" x2="0.9" y2="0.95">
          <stop offset="0%" stopColor="#fff3a0" />
          <stop offset="42%" stopColor="#f5c518" />
          <stop offset="100%" stopColor="#c99212" />
        </linearGradient>
        <radialGradient id={sheen} cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#fffadf" stopOpacity="0.92" />
          <stop offset="50%" stopColor="#f5c518" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#8a6410" stopOpacity="0.38" />
        </radialGradient>
      </defs>

      <ellipse cx="60" cy="70" rx="52" ry="50" fill={`url(#${rim})`} />
      <circle cx="60" cy="58" r="52" fill={`url(#${rim})`} />
      <circle cx="60" cy="58" r="45" fill={`url(#${face})`} />
      <circle cx="60" cy="58" r="45" fill={`url(#${sheen})`} />
      <circle
        cx="60"
        cy="58"
        r="41"
        fill="none"
        stroke="#a67c00"
        strokeWidth="1.5"
        opacity="0.55"
      />

      <g transform="translate(60 58)">
        <circle r="20" fill="none" stroke="#866210" strokeWidth="6.8" />
        <path
          d="M-16 -5.5 H14"
          stroke="#866210"
          strokeWidth="6.8"
          strokeLinecap="round"
        />
        <path
          d="M-9 7.5 L16.5 -12"
          stroke="#ffe9a0"
          strokeWidth="4.6"
          strokeLinecap="round"
        />
      </g>

      <ellipse
        className="ef-coin-shine"
        cx="44"
        cy="40"
        rx="13"
        ry="8"
        fill="#fff8d0"
        transform="rotate(-26 44 40)"
      />
    </svg>
  );
}
