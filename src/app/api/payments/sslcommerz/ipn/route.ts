import { NextResponse } from "next/server";
import { verifySslCommerzIpn } from "@/lib/payments/sslcommerz";

/**
 * SSLCommerz Instant Payment Notification endpoint.
 * Remains non-operational until merchant credentials and signed verification are configured.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const payload: Record<string, string> = {};
  if (form) {
    form.forEach((value, key) => {
      payload[key] = String(value);
    });
  }

  const result = await verifySslCommerzIpn(payload);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 503 });
  }

  return NextResponse.json({ ok: true });
}
