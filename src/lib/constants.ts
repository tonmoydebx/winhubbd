export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? "WinHub BD";
export const SITE_DOMAIN = "winhubbd.com";
export const SITE_TAGLINE = "Coins · Training · Tournaments in Bangladesh.";
export const DEFAULT_LOCALE = "en";
export const CURRENCY = "BDT";
export const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "support@winhubbd.com";

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Pending Payment",
  PAYMENT_VERIFICATION: "Payment Verification",
  PAID: "Paid",
  PROCESSING: "Processing",
  COMPLETED: "Completed",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

export const PLATFORM_LABELS: Record<string, string> = {
  ANDROID: "Android",
  IOS: "iOS",
  STEAM: "Steam",
  ALL: "All Platforms",
};

/** Fallback labels when a tag key has no DB row (Auto inference). */
export const PACK_TAG_LABELS: Record<string, string> = {
  PLAYER: "Player pack",
  MANAGER: "Manager",
  COIN: "Coin",
};
