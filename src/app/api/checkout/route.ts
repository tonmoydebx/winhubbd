import { NextResponse } from "next/server";
import { PaymentMethod, PaymentStatus, OrderStatus } from "@prisma/client";
import { nanoid } from "nanoid";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createOrderNumber } from "@/lib/orders";
import { checkoutSchema } from "@/lib/validations";
import { rateLimit } from "@/lib/rate-limit";
import { writeAuditLog } from "@/lib/audit";
import { isPaymentMethodActive } from "@/lib/payments";
import { initiateSslCommerzPayment } from "@/lib/payments/sslcommerz";
import { initiateBkashPayment } from "@/lib/payments/bkash";
import { assertSameOrigin, getClientIp } from "@/lib/security";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limited = rateLimit(`checkout:${ip}`, 15, 60_000);
  if (!limited.success) {
    return NextResponse.json(
      { error: "Too many checkout attempts. Please wait a minute." },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid checkout payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const session = await auth();

  if (!(await isPaymentMethodActive(data.paymentMethod))) {
    return NextResponse.json(
      {
        error:
          "Selected payment method is not available. Choose an active method or enable it in Admin → Payments.",
      },
      { status: 400 },
    );
  }

  const variants = await prisma.productVariant.findMany({
    where: {
      id: { in: data.items.map((i) => i.variantId) },
      isAvailable: true,
      product: { status: "ACTIVE" },
    },
    include: { product: true },
  });

  if (variants.length !== data.items.length) {
    return NextResponse.json(
      { error: "One or more selected packages are unavailable." },
      { status: 400 },
    );
  }

  const lineItems = data.items.map((item) => {
    const variant = variants.find((v) => v.id === item.variantId)!;
    return {
      variant,
      quantity: item.quantity,
      totalPrice: variant.priceBdt * item.quantity,
    };
  });

  const subtotalBdt = lineItems.reduce((sum, item) => sum + item.totalPrice, 0);
  let discountBdt = 0;
  let couponId: string | undefined;
  let couponCode: string | undefined;

  if (data.couponCode) {
    const coupon = await prisma.coupon.findUnique({
      where: { code: data.couponCode.toUpperCase() },
    });
    const now = new Date();
    if (
      coupon &&
      coupon.isActive &&
      (!coupon.startsAt || coupon.startsAt <= now) &&
      (!coupon.endsAt || coupon.endsAt >= now) &&
      (!coupon.maxUses || coupon.usedCount < coupon.maxUses) &&
      (!coupon.minOrderBdt || subtotalBdt >= coupon.minOrderBdt)
    ) {
      discountBdt =
        coupon.discountType === "PERCENT"
          ? Math.floor((subtotalBdt * coupon.discountValue) / 100)
          : coupon.discountValue;
      discountBdt = Math.min(discountBdt, subtotalBdt);
      couponId = coupon.id;
      couponCode = coupon.code;
    }
  }

  const totalBdt = subtotalBdt - discountBdt;
  const orderNumber = createOrderNumber();
  const idempotencyKey = nanoid();

  const isManual =
    data.paymentMethod === PaymentMethod.MANUAL_BKASH ||
    data.paymentMethod === PaymentMethod.MANUAL_NAGAD ||
    data.paymentMethod === PaymentMethod.MANUAL_BANK;

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderNumber,
        userId: session?.user?.id,
        guestEmail: session?.user ? undefined : data.contactEmail.toLowerCase(),
        guestPhone: session?.user ? undefined : data.contactPhone,
        status: isManual
          ? OrderStatus.PENDING_PAYMENT
          : OrderStatus.PENDING_PAYMENT,
        subtotalBdt,
        discountBdt,
        totalBdt,
        couponId,
        couponCode,
        customerNote: data.customerNote,
        deliveryPlatform: data.deliveryPlatform,
        contactEmail: data.contactEmail.toLowerCase(),
        contactPhone: data.contactPhone,
        items: {
          create: lineItems.map((item) => ({
            variantId: item.variant.id,
            productName: item.variant.product.name,
            variantName: item.variant.name,
            platform: item.variant.platform,
            coinAmount: item.variant.coinAmount,
            unitPrice: item.variant.priceBdt,
            quantity: item.quantity,
            totalPrice: item.totalPrice,
            sku: item.variant.sku,
          })),
        },
        payments: {
          create: {
            userId: session?.user?.id,
            method: data.paymentMethod,
            status: PaymentStatus.PENDING,
            amountBdt: totalBdt,
            idempotencyKey,
          },
        },
      },
      include: { payments: true, items: true },
    });

    if (couponId) {
      await tx.coupon.update({
        where: { id: couponId },
        data: { usedCount: { increment: 1 } },
      });
    }

    return created;
  });

  await writeAuditLog({
    userId: session?.user?.id,
    action: "ORDER_CREATED",
    entityType: "Order",
    entityId: order.id,
    metadata: { orderNumber, totalBdt, paymentMethod: data.paymentMethod },
    ipAddress: ip,
  });

  if (data.paymentMethod === PaymentMethod.SSLCOMMERZ) {
    const result = await initiateSslCommerzPayment({
      orderNumber: order.orderNumber,
      amountBdt: totalBdt,
      customerName: session?.user?.name ?? "Customer",
      customerEmail: data.contactEmail,
      customerPhone: data.contactPhone,
      successUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/orders/${order.orderNumber}?paid=1`,
      failUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/checkout?failed=1`,
      cancelUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/checkout?cancelled=1`,
      ipnUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/api/payments/sslcommerz/ipn`,
    });
    if (!result.ok) {
      return NextResponse.json({
        orderNumber: order.orderNumber,
        trackingToken: order.trackingToken,
        payment: { status: "unavailable", message: result.error },
      });
    }
  }

  if (data.paymentMethod === PaymentMethod.BKASH_API) {
    const result = await initiateBkashPayment({
      orderNumber: order.orderNumber,
      amountBdt: totalBdt,
      callbackUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/api/payments/bkash/callback`,
    });
    if (!result.ok) {
      return NextResponse.json({
        orderNumber: order.orderNumber,
        trackingToken: order.trackingToken,
        payment: { status: "unavailable", message: result.error },
      });
    }
  }

  const tokenQuery = `token=${encodeURIComponent(order.trackingToken)}`;

  return NextResponse.json({
    orderNumber: order.orderNumber,
    trackingToken: order.trackingToken,
    orderId: order.id,
    totalBdt,
    paymentMethod: data.paymentMethod,
    next:
      isManual
        ? `/orders/${order.orderNumber}/pay?${tokenQuery}`
        : `/orders/${order.orderNumber}?${tokenQuery}`,
  });
}
