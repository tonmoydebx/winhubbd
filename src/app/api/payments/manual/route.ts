import { NextResponse } from "next/server";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { manualPaymentSchema } from "@/lib/validations";
import { rateLimit } from "@/lib/rate-limit";
import { writeAuditLog } from "@/lib/audit";
import { assertSameOrigin, getClientIp } from "@/lib/security";
import { getSettings } from "@/lib/settings";
import {
  buildPaymentProofWhatsAppText,
  buildWhatsAppLink,
} from "@/lib/whatsapp";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limited = rateLimit(`manual-pay:${ip}`, 10, 60_000);
  if (!limited.success) {
    return NextResponse.json({ error: "Too many attempts." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = manualPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment details" }, { status: 400 });
  }

  const session = await auth();
  const { orderId, senderNumber, transactionId, manualNote, trackingToken } =
    parsed.data;

  const existingTxn = await prisma.payment.findFirst({
    where: {
      transactionId,
      status: {
        in: [PaymentStatus.AWAITING_VERIFICATION, PaymentStatus.COMPLETED],
      },
    },
  });
  if (existingTxn) {
    return NextResponse.json(
      { error: "This Transaction ID was already submitted." },
      { status: 409 },
    );
  }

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
    order.status === OrderStatus.COMPLETED ||
    order.status === OrderStatus.PAID
  ) {
    return NextResponse.json(
      { error: "Order payment already completed." },
      { status: 409 },
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        senderNumber,
        transactionId,
        manualNote,
        status: PaymentStatus.AWAITING_VERIFICATION,
      },
    });
    await tx.paymentTransaction.create({
      data: {
        paymentId: payment.id,
        eventType: "MANUAL_SUBMITTED",
        status: PaymentStatus.AWAITING_VERIFICATION,
        amountBdt: payment.amountBdt,
        providerRef: transactionId,
        payload: JSON.stringify({ senderNumber, manualNote }),
      },
    });
    await tx.order.update({
      where: { id: order.id },
      data: { status: OrderStatus.PAYMENT_VERIFICATION },
    });
  });

  await writeAuditLog({
    userId: session?.user?.id,
    action: "MANUAL_PAYMENT_SUBMITTED",
    entityType: "Order",
    entityId: order.id,
    metadata: { transactionId },
    ipAddress: ip,
  });

  // Private ping only — no order/PII/payment fields in the draft.
  const settings = await getSettings();
  const whatsappUrl = buildWhatsAppLink(
    settings.support_whatsapp,
    buildPaymentProofWhatsAppText({ orderNumber: order.orderNumber }),
  );

  return NextResponse.json({
    ok: true,
    orderNumber: order.orderNumber,
    status: OrderStatus.PAYMENT_VERIFICATION,
    whatsappUrl,
  });
}
