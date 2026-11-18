/**
 * bKash Checkout API integration stub.
 * Use only official bKash merchant APIs with issued credentials.
 * Docs: https://developer.bka.sh/
 */

export async function initiateBkashPayment(_input: {
  orderNumber: string;
  amountBdt: number;
  callbackUrl: string;
  intent?: "sale";
}) {
  const ready =
    process.env.BKASH_APP_KEY &&
    process.env.BKASH_APP_SECRET &&
    process.env.BKASH_USERNAME &&
    process.env.BKASH_PASSWORD;

  if (!ready) {
    return {
      ok: false as const,
      error:
        "bKash API is not configured. Set BKASH_APP_KEY, BKASH_APP_SECRET, BKASH_USERNAME, and BKASH_PASSWORD.",
    };
  }

  return {
    ok: false as const,
    error:
      "bKash API credentials are present but live checkout is disabled until merchant sandbox/production validation is completed.",
  };
}

export async function executeBkashPayment(_paymentID: string) {
  return {
    ok: false as const,
    error: "bKash execute is unavailable until merchant validation is completed.",
  };
}
