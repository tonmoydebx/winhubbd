/**
 * SSLCommerz integration stub.
 * Wire official initiate + IPN verification only after merchant credentials are issued.
 * Docs: https://developer.sslcommerz.com/
 */

export type SslCommerzInitInput = {
  orderNumber: string;
  amountBdt: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
  ipnUrl: string;
};

export async function initiateSslCommerzPayment(_input: SslCommerzInitInput) {
  if (!process.env.SSLCOMMERZ_STORE_ID || !process.env.SSLCOMMERZ_STORE_PASSWORD) {
    return {
      ok: false as const,
      error:
        "SSLCommerz is not configured. Set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWORD.",
    };
  }

  // Intentionally not calling the live API without verified merchant credentials.
  return {
    ok: false as const,
    error:
      "SSLCommerz credentials are present but live initiation is disabled until merchant validation is completed in production.",
  };
}

export async function verifySslCommerzIpn(_payload: Record<string, string>) {
  if (!process.env.SSLCOMMERZ_STORE_ID || !process.env.SSLCOMMERZ_STORE_PASSWORD) {
    return { ok: false as const, error: "SSLCommerz is not configured." };
  }

  return {
    ok: false as const,
    error: "SSLCommerz IPN verification requires production merchant validation.",
  };
}
