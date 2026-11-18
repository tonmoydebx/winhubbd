import { cache } from "react";
import { PaymentMethod } from "@prisma/client";
import { getSettings } from "@/lib/settings";
import {
  PAYMENT_ENABLE_KEYS,
  PAYMENT_METHOD_LABELS,
  settingFlagEnabled,
} from "@/lib/payments/methods";

export type PaymentProviderStatus = {
  method: PaymentMethod;
  label: string;
  enabled: boolean;
  ready: boolean;
  active: boolean;
  description: string;
};

function hasText(value?: string | null) {
  return Boolean(value?.trim());
}

/**
 * Request-cached payment catalog.
 * Active = admin enabled AND ready (numbers / env credentials).
 */
export const getPaymentProviderStatus = cache(
  async (): Promise<PaymentProviderStatus[]> => {
    const settings = await getSettings();
    const sslReady = Boolean(
      process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWORD,
    );
    const bkashApiReady = Boolean(
      process.env.BKASH_APP_KEY &&
        process.env.BKASH_APP_SECRET &&
        process.env.BKASH_USERNAME &&
        process.env.BKASH_PASSWORD,
    );

    const rows: Array<{
      method: PaymentMethod;
      ready: boolean;
      defaultEnabled: boolean;
      description: string;
    }> = [
      {
        method: PaymentMethod.MANUAL_BKASH,
        ready: hasText(settings.manual_bkash_number),
        defaultEnabled: true,
        description: hasText(settings.manual_bkash_number)
          ? `Pay to ${settings.manual_bkash_number}, then submit Transaction ID`
          : "Add a bKash number below to make this ready.",
      },
      {
        method: PaymentMethod.MANUAL_NAGAD,
        ready: hasText(settings.manual_nagad_number),
        defaultEnabled: true,
        description: hasText(settings.manual_nagad_number)
          ? `Pay to ${settings.manual_nagad_number}, then submit Transaction ID`
          : "Add a Nagad number below to make this ready.",
      },
      {
        method: PaymentMethod.MANUAL_BANK,
        ready: hasText(settings.manual_bank_details),
        defaultEnabled: true,
        description: hasText(settings.manual_bank_details)
          ? "Pay by bank transfer, then submit proof for verification"
          : "Add bank details below to make this ready.",
      },
      {
        method: PaymentMethod.SSLCOMMERZ,
        ready: sslReady,
        defaultEnabled: false,
        description: sslReady
          ? "Card and local wallets via SSLCommerz."
          : "Add SSLCOMMERZ_STORE_ID / SSLCOMMERZ_STORE_PASSWORD in server env.",
      },
      {
        method: PaymentMethod.BKASH_API,
        ready: bkashApiReady,
        defaultEnabled: false,
        description: bkashApiReady
          ? "Official bKash tokenized checkout."
          : "Add BKASH_* merchant credentials in server env.",
      },
    ];

    return rows.map((row) => {
      const enabled = settingFlagEnabled(
        settings,
        PAYMENT_ENABLE_KEYS[row.method],
        row.defaultEnabled,
      );
      return {
        method: row.method,
        label: PAYMENT_METHOD_LABELS[row.method],
        enabled,
        ready: row.ready,
        active: enabled && row.ready,
        description: row.description,
      };
    });
  },
);

export async function getCheckoutPaymentMethods() {
  return (await getPaymentProviderStatus()).filter((p) => p.active);
}

export async function isPaymentMethodActive(method: PaymentMethod) {
  return (
    (await getPaymentProviderStatus()).find((p) => p.method === method)
      ?.active ?? false
  );
}
