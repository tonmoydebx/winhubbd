import { NextResponse } from "next/server";
import { PaymentMethod } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPaymentProviderStatus } from "@/lib/payments";
import { isManualPaymentMethod } from "@/lib/payments/methods";
import { getSettings } from "@/lib/settings";
import { getClientIp } from "@/lib/security";
import { rateLimit } from "@/lib/rate-limit";

function targetFor(
  method: PaymentMethod,
  settings: Record<string, string>,
) {
  if (method === PaymentMethod.MANUAL_BKASH) {
    return {
      method,
      label: "bKash",
      value: settings.manual_bkash_number.trim(),
    };
  }
  if (method === PaymentMethod.MANUAL_NAGAD) {
    return {
      method,
      label: "Nagad",
      value: settings.manual_nagad_number.trim(),
    };
  }
  return {
    method,
    label: "Bank transfer",
    value: settings.manual_bank_details.trim(),
    multiline: true as const,
  };
}

/**
 * Order pay/status payload — gated by tracking token or session ownership.
 * Prevents A01 IDOR via guessable order numbers.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ orderNumber: string }> },
) {
  const ip = getClientIp(request);
  const limited = rateLimit(`order-get:${ip}`, 40, 60_000);
  if (!limited.success) {
    return NextResponse.json({ error: "Too many attempts." }, { status: 429 });
  }

  const { orderNumber } = await context.params;
  const url = new URL(request.url);
  const token = url.searchParams.get("token")?.trim() ?? "";

  const order = await prisma.order.findUnique({
    where: { orderNumber: orderNumber.toUpperCase() },
    include: {
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const session = await auth();
  const isOwner =
    Boolean(session?.user?.id) && order.userId === session?.user?.id;
  const isStaff =
    session?.user?.role === "ADMIN" || session?.user?.role === "SUPPORT";
  const hasToken = token.length > 0 && token === order.trackingToken;

  if (!isOwner && !isStaff && !hasToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [settings, providers] = await Promise.all([
    getSettings(),
    getPaymentProviderStatus(),
  ]);

  const activeManual = providers.filter(
    (p) => p.active && isManualPaymentMethod(p.method),
  );

  const chosen = order.payments[0]?.method;
  const current =
    chosen && isManualPaymentMethod(chosen)
      ? activeManual.find((p) => p.method === chosen)
      : undefined;

  const payTargets = current ? [targetFor(current.method, settings)] : [];

  const availableMethods = activeManual.map((p) => ({
    ...targetFor(p.method, settings),
    selected: p.method === chosen,
  }));

  const canChangeMethod =
    availableMethods.length > 1 &&
    order.status !== "PAID" &&
    order.status !== "COMPLETED" &&
    order.status !== "CANCELLED" &&
    order.status !== "REFUNDED" &&
    order.payments[0]?.status !== "COMPLETED";

  // Minimal pay payload only — no contact PII, admin WhatsApp, or item dump.
  return NextResponse.json({
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    totalBdt: order.totalBdt,
    paymentMethod: chosen,
    paymentStatus: order.payments[0]?.status,
    payTargets,
    availableMethods,
    canChangeMethod,
  });
}
