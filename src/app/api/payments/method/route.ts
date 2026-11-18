import { NextResponse } from "next/server";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { isPaymentMethodActive } from "@/lib/payments";
import { rateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, getClientIp } from "@/lib/security";
import { switchPaymentMethodSchema } from "@/lib/validations";

/** Let buyers switch to another active manual method before proof is approved. */
export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limited = rateLimit(`pay-method:${ip}`, 20, 60_000);
  if (!limited.success) {
    return NextResponse.json({ error: "Too many attempts." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = switchPaymentMethodSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { orderId, paymentMethod, trackingToken } = parsed.data;

  if (!(await isPaymentMethodActive(paymentMethod))) {
    return NextResponse.json(
      { error: "That payment method is not available right now." },
      { status: 400 },
    );
  }

  const session = await auth();
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payments: { orderBy: { createdAt: "desc" }, take: 1 } },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const isOwner =
    Boolean(session?.user?.id) && order.userId === session?.user?.id;
  const isStaff =
    session?.user?.role === "ADMIN" || session?.user?.role === "SUPPORT";
  const hasToken =
    Boolean(trackingToken) && trackingToken === order.trackingToken;

  if (!isOwner && !isStaff && !hasToken) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const payment = order.payments[0];
  if (!payment) {
    return NextResponse.json({ error: "Payment record missing" }, { status: 400 });
  }

  if (
    payment.status === PaymentStatus.COMPLETED ||
    order.status === OrderStatus.PAID ||
    order.status === OrderStatus.COMPLETED ||
    order.status === OrderStatus.CANCELLED ||
    order.status === OrderStatus.REFUNDED
  ) {
    return NextResponse.json(
      { error: "Payment method can no longer be changed for this order." },
      { status: 409 },
    );
  }

  if (payment.method === paymentMethod) {
    return NextResponse.json({ ok: true, paymentMethod, unchanged: true });
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        method: paymentMethod,
        status: PaymentStatus.PENDING,
        senderNumber: null,
        transactionId: null,
        manualNote: null,
        verifiedAt: null,
        verifiedById: null,
      },
    });
    await tx.paymentTransaction.create({
      data: {
        paymentId: payment.id,
        eventType: "METHOD_CHANGED",
        status: PaymentStatus.PENDING,
        amountBdt: payment.amountBdt,
        payload: JSON.stringify({
          from: payment.method,
          to: paymentMethod,
        }),
      },
    });
    await tx.order.update({
      where: { id: order.id },
      data: { status: OrderStatus.PENDING_PAYMENT },
    });
  });

  await writeAuditLog({
    userId: session?.user?.id,
    action: "PAYMENT_METHOD_CHANGED",
    entityType: "Order",
    entityId: order.id,
    metadata: { from: payment.method, to: paymentMethod },
    ipAddress: ip,
  });

  return NextResponse.json({
    ok: true,
    paymentMethod,
    orderNumber: order.orderNumber,
  });
}
