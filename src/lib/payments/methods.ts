import { PaymentMethod } from "@prisma/client";

export const MANUAL_PAYMENT_METHODS = [
  PaymentMethod.MANUAL_BKASH,
  PaymentMethod.MANUAL_NAGAD,
  PaymentMethod.MANUAL_BANK,
] as const;

export type ManualPaymentMethod = (typeof MANUAL_PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  MANUAL_BKASH: "bKash (Manual)",
  MANUAL_NAGAD: "Nagad (Manual)",
  MANUAL_BANK: "Bank Transfer",
  SSLCOMMERZ: "SSLCommerz",
  BKASH_API: "bKash API",
};

/** Settings keys that turn a method on/off in admin. */
export const PAYMENT_ENABLE_KEYS: Record<PaymentMethod, string> = {
  MANUAL_BKASH: "pay_enable_manual_bkash",
  MANUAL_NAGAD: "pay_enable_manual_nagad",
  MANUAL_BANK: "pay_enable_manual_bank",
  SSLCOMMERZ: "pay_enable_sslcommerz",
  BKASH_API: "pay_enable_bkash_api",
};

export function isManualPaymentMethod(
  method: string,
): method is ManualPaymentMethod {
  return (MANUAL_PAYMENT_METHODS as readonly string[]).includes(method);
}

export function settingFlagEnabled(
  settings: Record<string, string>,
  key: string,
  defaultEnabled = true,
) {
  const raw = settings[key];
  if (raw == null || raw === "") return defaultEnabled;
  return raw === "true" || raw === "1" || raw === "on";
}
