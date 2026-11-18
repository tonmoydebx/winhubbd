import { NextResponse } from "next/server";
import { executeBkashPayment } from "@/lib/payments/bkash";

/**
 * bKash payment callback.
 * Does not mark orders paid until official execute + verification succeeds.
 */
export async function GET(request: Request) {
  const paymentID = new URL(request.url).searchParams.get("paymentID");
  if (!paymentID) {
    return NextResponse.json({ error: "Missing paymentID" }, { status: 400 });
  }

  const result = await executeBkashPayment(paymentID);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 503 });
  }

  return NextResponse.json({ ok: true });
}
