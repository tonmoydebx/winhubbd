"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { requireAdmin, requireStrictAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { getSettings, setSettings } from "@/lib/settings";
import { productSchema, variantSchema } from "@/lib/validations";
import {
  buildVariantSku,
  formBool,
  formDate,
  formInt,
  formNullableString,
  formString,
  redirectWith,
  safeReturnPath,
  slugify,
} from "@/lib/admin";
import { saveProductImage } from "@/lib/uploads";
import { shopTagKeyFromLabel } from "@/lib/shop/shop-tags";
import {
  MANUAL_PAYMENT_METHODS,
  PAYMENT_ENABLE_KEYS,
} from "@/lib/payments/methods";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

function parseOrFail<T extends z.ZodType>(
  schema: T,
  data: unknown,
  returnTo: string,
): z.output<T> {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path.length ? `${issue.path.join(".")}: ` : "";
    redirectWith(returnTo, "error", `${field}${issue.message}`);
  }
  return parsed.data;
}

function isUniqueViolation(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

function revalidateStorefront(productSlug?: string | null) {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/game-top-up");
  // Invalidate every product PDP under the shop `[slug]` route
  revalidatePath("/[slug]", "page");
  if (productSlug) {
    revalidatePath(`/${productSlug}`);
  }
}

const MANUAL_METHODS = MANUAL_PAYMENT_METHODS;
const PAID_STATES = ["PAID", "PROCESSING", "COMPLETED"] as const;

/* -------------------------------------------------------------------------- */
/* Orders                                                                      */
/* -------------------------------------------------------------------------- */

const orderStatusSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum([
    "PENDING_PAYMENT",
    "PAYMENT_VERIFICATION",
    "PAID",
    "PROCESSING",
    "COMPLETED",
    "FAILED",
    "CANCELLED",
    "REFUNDED",
  ]),
  adminNote: z.string().max(2000).optional(),
});

export async function updateOrderStatus(formData: FormData) {
  const actor = await requireAdmin();
  const orderId = formString(formData, "orderId") ?? "";
  const returnTo = safeReturnPath(formData, `/mainadmin_panel/orders/${orderId}`);

  const input = parseOrFail(
    orderStatusSchema,
    {
      orderId,
      status: formString(formData, "status"),
      adminNote: formString(formData, "adminNote"),
    },
    returnTo,
  );

  // Refunds touch money: restrict to full admins.
  if (input.status === "REFUNDED") {
    await requireStrictAdmin();
  }

  const order = await prisma.order.findUnique({
    where: { id: input.orderId },
    include: { payments: true },
  });
  if (!order) redirectWith("/mainadmin_panel/orders", "error", "Order not found");

  if (order.status === input.status) {
    redirectWith(returnTo, "error", "Order already has that status");
  }
  if (order.status === "REFUNDED") {
    redirectWith(returnTo, "error", "Refunded orders cannot change status");
  }

  const hasVerifiedPayment = order.payments.some((p) => p.status === "COMPLETED");

  // Never mark an order as paid/fulfilled without a verified payment record.
  if ((PAID_STATES as readonly string[]).includes(input.status) && !hasVerifiedPayment) {
    redirectWith(
      returnTo,
      "error",
      "A verified (completed) payment is required before moving to Paid, Processing or Completed.",
    );
  }
  if (input.status === "REFUNDED" && !hasVerifiedPayment) {
    redirectWith(returnTo, "error", "Only orders with a verified payment can be refunded.");
  }
  if (
    (input.status === "CANCELLED" || input.status === "FAILED") &&
    hasVerifiedPayment
  ) {
    redirectWith(
      returnTo,
      "error",
      "This order has a verified payment. Use the Refunded status instead.",
    );
  }

  const now = new Date();
  const data: Prisma.OrderUpdateInput = {
    status: input.status,
    ...(input.adminNote !== undefined ? { adminNote: input.adminNote } : {}),
  };
  if (input.status === "PAID" && !order.paidAt) data.paidAt = now;
  if (input.status === "COMPLETED") data.completedAt = now;
  if (input.status === "CANCELLED") data.cancelledAt = now;

  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: order.id }, data });
    if (input.status === "REFUNDED") {
      await tx.payment.updateMany({
        where: { orderId: order.id, status: "COMPLETED" },
        data: { status: "REFUNDED" },
      });
    }
  });

  await writeAuditLog({
    userId: actor.id,
    action: "order.status_updated",
    entityType: "Order",
    entityId: order.id,
    metadata: { from: order.status, to: input.status, orderNumber: order.orderNumber },
  });

  revalidatePath("/mainadmin_panel/orders");
  revalidatePath(`/mainadmin_panel/orders/${order.id}`);
  revalidatePath("/mainadmin_panel");
  redirectWith(returnTo, "saved", `Order status updated to ${input.status}`);
}

export async function updateOrderNote(formData: FormData) {
  const actor = await requireAdmin();
  const orderId = formString(formData, "orderId") ?? "";
  const returnTo = safeReturnPath(formData, `/mainadmin_panel/orders/${orderId}`);

  const input = parseOrFail(
    z.object({ orderId: z.string().min(1), adminNote: z.string().max(2000) }),
    { orderId, adminNote: formString(formData, "adminNote") ?? "" },
    returnTo,
  );

  const exists = await prisma.order.findUnique({
    where: { id: input.orderId },
    select: { id: true },
  });
  if (!exists) redirectWith("/mainadmin_panel/orders", "error", "Order not found");

  await prisma.order.update({
    where: { id: input.orderId },
    data: { adminNote: input.adminNote || null },
  });

  await writeAuditLog({
    userId: actor.id,
    action: "order.note_updated",
    entityType: "Order",
    entityId: input.orderId,
  });

  revalidatePath(`/mainadmin_panel/orders/${input.orderId}`);
  redirectWith(returnTo, "saved", "Admin note saved");
}

const verifyPaymentSchema = z.object({
  paymentId: z.string().min(1),
  decision: z.enum(["approve", "reject"]),
  note: z.string().max(300).optional(),
});

/**
 * Manual payment verification only. Gateway payments (SSLCommerz, bKash API)
 * must be confirmed by their verified server-side callbacks, never by hand.
 */
export async function verifyPayment(formData: FormData) {
  const actor = await requireAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/payments");

  const input = parseOrFail(
    verifyPaymentSchema,
    {
      paymentId: formString(formData, "paymentId"),
      decision: formString(formData, "decision"),
      note: formString(formData, "note"),
    },
    returnTo,
  );

  const payment = await prisma.payment.findUnique({
    where: { id: input.paymentId },
    include: { order: true },
  });
  if (!payment) redirectWith(returnTo, "error", "Payment not found");

  if (!(MANUAL_METHODS as readonly string[]).includes(payment.method)) {
    redirectWith(
      returnTo,
      "error",
      "Gateway payments are confirmed by the provider and cannot be verified manually.",
    );
  }
  if (payment.status !== "AWAITING_VERIFICATION") {
    redirectWith(returnTo, "error", "Payment is not awaiting verification");
  }
  if (
    payment.order.status !== "PENDING_PAYMENT" &&
    payment.order.status !== "PAYMENT_VERIFICATION"
  ) {
    redirectWith(returnTo, "error", "Order is no longer awaiting payment");
  }

  const now = new Date();

  if (input.decision === "approve") {
    if (payment.amountBdt !== payment.order.totalBdt) {
      redirectWith(
        returnTo,
        "error",
        `Submitted amount (${payment.amountBdt}) does not match order total (${payment.order.totalBdt}). Reject or investigate.`,
      );
    }

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "COMPLETED",
          verifiedById: actor.id,
          verifiedAt: now,
          manualNote: input.note ?? payment.manualNote,
        },
      }),
      prisma.order.update({
        where: { id: payment.orderId },
        data: { status: "PAID", paidAt: payment.order.paidAt ?? now },
      }),
      prisma.paymentTransaction.create({
        data: {
          paymentId: payment.id,
          eventType: "ADMIN_VERIFIED",
          status: "COMPLETED",
          amountBdt: payment.amountBdt,
          providerRef: payment.transactionId,
          payload: JSON.stringify({ verifiedBy: actor.id, note: input.note ?? null }),
        },
      }),
    ]);
  } else {
    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "FAILED",
          verifiedById: actor.id,
          verifiedAt: now,
          manualNote: input.note ?? payment.manualNote,
        },
      }),
      prisma.order.update({
        where: { id: payment.orderId },
        data: { status: "PENDING_PAYMENT" },
      }),
      prisma.paymentTransaction.create({
        data: {
          paymentId: payment.id,
          eventType: "ADMIN_REJECTED",
          status: "FAILED",
          amountBdt: payment.amountBdt,
          providerRef: payment.transactionId,
          payload: JSON.stringify({ rejectedBy: actor.id, note: input.note ?? null }),
        },
      }),
    ]);
  }

  await writeAuditLog({
    userId: actor.id,
    action: input.decision === "approve" ? "payment.verified" : "payment.rejected",
    entityType: "Payment",
    entityId: payment.id,
    metadata: {
      orderId: payment.orderId,
      orderNumber: payment.order.orderNumber,
      amountBdt: payment.amountBdt,
      transactionId: payment.transactionId,
    },
  });

  revalidatePath("/mainadmin_panel/payments");
  revalidatePath(`/mainadmin_panel/orders/${payment.orderId}`);
  revalidatePath("/mainadmin_panel/orders");
  revalidatePath("/mainadmin_panel");
  redirectWith(
    returnTo,
    "saved",
    input.decision === "approve" ? "Payment verified, order marked as paid" : "Payment rejected",
  );
}

/** Admin enters Trx/sender and marks a manual payment paid in one step. */
export async function adminConfirmManualPayment(formData: FormData) {
  const actor = await requireAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/orders");

  const input = parseOrFail(
    z.object({
      paymentId: z.string().min(1),
      senderNumber: z.string().trim().min(8).max(20),
      transactionId: z.string().trim().min(4).max(80),
      note: z.string().max(300).optional(),
    }),
    {
      paymentId: formString(formData, "paymentId"),
      senderNumber: formString(formData, "senderNumber"),
      transactionId: formString(formData, "transactionId"),
      note: formString(formData, "note"),
    },
    returnTo,
  );

  const payment = await prisma.payment.findUnique({
    where: { id: input.paymentId },
    include: { order: true },
  });
  if (!payment) redirectWith(returnTo, "error", "Payment not found");

  if (!(MANUAL_METHODS as readonly string[]).includes(payment.method)) {
    redirectWith(returnTo, "error", "Only manual payments can be confirmed this way");
  }
  if (payment.status === "COMPLETED" || payment.status === "REFUNDED") {
    redirectWith(returnTo, "error", "Payment already settled");
  }
  if (
    payment.order.status === "COMPLETED" ||
    payment.order.status === "CANCELLED" ||
    payment.order.status === "REFUNDED"
  ) {
    redirectWith(returnTo, "error", "Order can no longer accept payment");
  }

  const duplicate = await prisma.payment.findFirst({
    where: {
      transactionId: input.transactionId,
      status: { in: ["AWAITING_VERIFICATION", "COMPLETED"] },
      NOT: { id: payment.id },
    },
  });
  if (duplicate) {
    redirectWith(returnTo, "error", "This Transaction ID was already used");
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.payment.update({
      where: { id: payment.id },
      data: {
        senderNumber: input.senderNumber,
        transactionId: input.transactionId,
        status: "COMPLETED",
        verifiedById: actor.id,
        verifiedAt: now,
        manualNote: input.note ?? payment.manualNote,
        amountBdt: payment.order.totalBdt,
      },
    }),
    prisma.order.update({
      where: { id: payment.orderId },
      data: {
        status: "PAID",
        paidAt: payment.order.paidAt ?? now,
      },
    }),
    prisma.paymentTransaction.create({
      data: {
        paymentId: payment.id,
        eventType: "ADMIN_CONFIRMED",
        status: "COMPLETED",
        amountBdt: payment.order.totalBdt,
        providerRef: input.transactionId,
        payload: JSON.stringify({
          confirmedBy: actor.id,
          note: input.note ?? null,
          senderNumber: input.senderNumber,
        }),
      },
    }),
  ]);

  await writeAuditLog({
    userId: actor.id,
    action: "payment.admin_confirmed",
    entityType: "Payment",
    entityId: payment.id,
    metadata: {
      orderId: payment.orderId,
      orderNumber: payment.order.orderNumber,
      transactionId: input.transactionId,
    },
  });

  revalidatePath("/mainadmin_panel/payments");
  revalidatePath(`/mainadmin_panel/orders/${payment.orderId}`);
  revalidatePath("/mainadmin_panel/orders");
  revalidatePath("/mainadmin_panel");
  redirectWith(returnTo, "saved", "Payment approved — order marked Paid");
}

/* -------------------------------------------------------------------------- */
/* Products                                                                    */
/* -------------------------------------------------------------------------- */

function readProductForm(formData: FormData) {
  const name = formString(formData, "name") ?? "";
  return {
    name,
    slug: slugify(formString(formData, "slug") ?? name),
    shortDescription: formNullableString(formData, "shortDescription"),
    description: formString(formData, "description"),
    categoryId: formString(formData, "categoryId") ?? null,
    shopTagId: formString(formData, "shopTagId") ?? null,
    status: formString(formData, "status"),
    isFeatured: formBool(formData, "isFeatured"),
    isBestSeller: formBool(formData, "isBestSeller"),
    deliveryInfo: formString(formData, "deliveryInfo"),
    estimatedDelivery: formNullableString(formData, "estimatedDelivery"),
    seoTitle: formString(formData, "seoTitle"),
    seoDescription: formString(formData, "seoDescription"),
    seoKeywords: formString(formData, "seoKeywords"),
  };
}

async function resolveProductImage(formData: FormData, current?: string | null) {
  // New upload always wins over clear / pasted URL
  try {
    const uploaded = await saveProductImage(formData.get("image") as File | null);
    if (uploaded) return uploaded;
  } catch (error) {
    throw error instanceof Error ? error : new Error("Image upload failed");
  }

  if (formBool(formData, "clearImage")) return null;

  // Empty pasted link clears so storefront can fall back to product image
  if (formData.has("imageUrl")) {
    return formNullableString(formData, "imageUrl");
  }

  return current ?? null;
}

export async function createProduct(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = "/mainadmin_panel/products/new";
  const input = parseOrFail(productSchema, readProductForm(formData), returnTo);

  let imageUrl: string | null = null;
  try {
    imageUrl = await resolveProductImage(formData);
  } catch (error) {
    redirectWith(
      returnTo,
      "error",
      error instanceof Error ? error.message : "Image upload failed",
    );
  }

  let product;
  try {
    product = await prisma.product.create({
      data: {
        ...input,
        categoryId: input.categoryId || null,
        shopTagId: input.shopTagId || null,
        isFeatured: input.isFeatured ?? false,
        isBestSeller: input.isBestSeller ?? false,
        imageUrl,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      redirectWith(returnTo, "error", "A product with that slug already exists");
    }
    throw error;
  }

  await writeAuditLog({
    userId: actor.id,
    action: "product.created",
    entityType: "Product",
    entityId: product.id,
    metadata: { name: product.name, slug: product.slug },
  });

  revalidatePath("/mainadmin_panel/products");
  revalidateStorefront(product.slug);
  redirect(`/mainadmin_panel/products/${product.id}?saved=${encodeURIComponent("Product created. Add coin packages below.")}`);
}

export async function updateProduct(formData: FormData) {
  const actor = await requireStrictAdmin();
  const id = formString(formData, "id") ?? "";
  const returnTo = safeReturnPath(formData, `/mainadmin_panel/products/${id}`);
  if (!id) redirectWith("/mainadmin_panel/products", "error", "Missing product id");

  const input = parseOrFail(productSchema, readProductForm(formData), returnTo);
  const existing = await prisma.product.findUnique({
    where: { id },
    select: {
      imageUrl: true,
      description: true,
      deliveryInfo: true,
      seoTitle: true,
      seoDescription: true,
      seoKeywords: true,
    },
  });
  if (!existing) redirectWith("/mainadmin_panel/products", "error", "Product not found");

  let imageUrl: string | null = existing.imageUrl;
  try {
    imageUrl = await resolveProductImage(formData, existing.imageUrl);
  } catch (error) {
    redirectWith(
      returnTo,
      "error",
      error instanceof Error ? error.message : "Image upload failed",
    );
  }

  try {
    await prisma.product.update({
      where: { id },
      data: {
        ...input,
        // Keep advanced fields if the simplified form omitted them
        description: input.description ?? existing.description,
        deliveryInfo: input.deliveryInfo ?? existing.deliveryInfo,
        seoTitle: input.seoTitle ?? existing.seoTitle,
        seoDescription: input.seoDescription ?? existing.seoDescription,
        seoKeywords: input.seoKeywords ?? existing.seoKeywords,
        categoryId: input.categoryId || null,
        shopTagId: input.shopTagId || null,
        isFeatured: input.isFeatured ?? false,
        isBestSeller: input.isBestSeller ?? false,
        imageUrl,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      redirectWith(returnTo, "error", "A product with that slug already exists");
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      redirectWith("/mainadmin_panel/products", "error", "Product not found");
    }
    throw error;
  }

  await writeAuditLog({
    userId: actor.id,
    action: "product.updated",
    entityType: "Product",
    entityId: id,
    metadata: { name: input.name, slug: input.slug, status: input.status },
  });

  revalidatePath("/mainadmin_panel/products");
  revalidatePath(`/mainadmin_panel/products/${id}`);
  revalidateStorefront(input.slug);
  redirectWith(returnTo, "saved", "Product saved");
}

export async function deleteProduct(formData: FormData) {
  const actor = await requireStrictAdmin();
  const id = formString(formData, "id") ?? "";
  const returnTo = "/mainadmin_panel/products";
  if (!id) redirectWith(returnTo, "error", "Missing product id");

  const product = await prisma.product.findUnique({
    where: { id },
    include: { variants: { select: { id: true } } },
  });
  if (!product) redirectWith(returnTo, "error", "Product not found");

  const variantIds = product.variants.map((v) => v.id);
  await prisma.$transaction(async (tx) => {
    if (variantIds.length) {
      await tx.orderItem.updateMany({
        where: { variantId: { in: variantIds } },
        data: { variantId: null },
      });
    }
    await tx.product.delete({ where: { id } });
  });

  await writeAuditLog({
    userId: actor.id,
    action: "product.deleted",
    entityType: "Product",
    entityId: id,
    metadata: { name: product.name, slug: product.slug },
  });

  revalidatePath("/mainadmin_panel/products");
  revalidateStorefront(product.slug);
  redirectWith(returnTo, "saved", `"${product.name}" deleted`);
}

export async function deleteVariant(formData: FormData) {
  const actor = await requireStrictAdmin();
  const productId = formString(formData, "productId") ?? "";
  const variantId = formString(formData, "variantId") ?? "";
  const returnTo = safeReturnPath(formData, `/mainadmin_panel/products/${productId}`);
  if (!variantId) redirectWith(returnTo, "error", "Missing package id");

  const variant = await prisma.productVariant.findFirst({
    where: { id: variantId, productId },
    include: { product: { select: { slug: true } } },
  });
  if (!variant) redirectWith(returnTo, "error", "Package not found");

  await prisma.$transaction(async (tx) => {
    await tx.orderItem.updateMany({
      where: { variantId },
      data: { variantId: null },
    });
    await tx.productVariant.delete({ where: { id: variantId } });
  });

  await writeAuditLog({
    userId: actor.id,
    action: "variant.deleted",
    entityType: "ProductVariant",
    entityId: variantId,
    metadata: { productId, sku: variant.sku, name: variant.name },
  });

  revalidatePath(`/mainadmin_panel/products/${productId}`);
  revalidatePath("/mainadmin_panel/products");
  revalidateStorefront(variant.product.slug);
  redirectWith(returnTo, "saved", `Package "${variant.name}" removed`);
}

export async function deleteVariants(formData: FormData) {
  const actor = await requireStrictAdmin();
  const productId = formString(formData, "productId") ?? "";
  const returnTo = safeReturnPath(
    formData,
    `/mainadmin_panel/products/${productId}`,
  );
  if (!productId) redirectWith(returnTo, "error", "Missing product id");

  const variantIds = formData
    .getAll("variantIds")
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim())
    .filter(Boolean);

  const uniqueIds = [...new Set(variantIds)];
  if (uniqueIds.length === 0) {
    redirectWith(returnTo, "error", "Select at least one package to remove");
  }
  if (uniqueIds.length > 100) {
    redirectWith(returnTo, "error", "Too many packages selected (max 100)");
  }

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, slug: true },
  });
  if (!product) redirectWith(returnTo, "error", "Product not found");

  const variants = await prisma.productVariant.findMany({
    where: { productId, id: { in: uniqueIds } },
    select: { id: true, name: true, sku: true },
  });
  if (variants.length === 0) {
    redirectWith(returnTo, "error", "No matching packages found");
  }

  const ids = variants.map((variant) => variant.id);
  await prisma.$transaction(async (tx) => {
    await tx.orderItem.updateMany({
      where: { variantId: { in: ids } },
      data: { variantId: null },
    });
    await tx.productVariant.deleteMany({
      where: { productId, id: { in: ids } },
    });
  });

  await writeAuditLog({
    userId: actor.id,
    action: "variants.bulk_deleted",
    entityType: "Product",
    entityId: productId,
    metadata: {
      count: ids.length,
      names: variants.map((variant) => variant.name).slice(0, 20),
    },
  });

  revalidatePath(`/mainadmin_panel/products/${productId}`);
  revalidatePath("/mainadmin_panel/products");
  revalidateStorefront(product.slug);
  redirectWith(
    returnTo,
    "saved",
    ids.length === 1
      ? `Package "${variants[0].name}" removed`
      : `${ids.length} packages removed`,
  );
}

/** Bulk-assign a section tag to selected packages on one product. */
export async function setVariantsShopTag(formData: FormData) {
  const actor = await requireStrictAdmin();
  const productId = formString(formData, "productId") ?? "";
  const returnTo = safeReturnPath(
    formData,
    `/mainadmin_panel/products/${productId}`,
  );
  if (!productId) redirectWith(returnTo, "error", "Missing product id");

  const shopTagId = formString(formData, "shopTagId") || null;
  const variantIds = formData
    .getAll("variantIds")
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim())
    .filter(Boolean);
  const uniqueIds = [...new Set(variantIds)];

  if (uniqueIds.length === 0) {
    redirectWith(returnTo, "error", "Select at least one package");
  }
  if (uniqueIds.length > 100) {
    redirectWith(returnTo, "error", "Too many packages selected (max 100)");
  }

  let tagLabel = "Auto";
  if (shopTagId) {
    const tag = await prisma.shopTag.findUnique({
      where: { id: shopTagId },
      select: { id: true, label: true },
    });
    if (!tag) redirectWith(returnTo, "error", "Selected tag not found");
    tagLabel = tag.label;
  }

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, slug: true },
  });
  if (!product) redirectWith(returnTo, "error", "Product not found");

  const result = await prisma.productVariant.updateMany({
    where: { productId, id: { in: uniqueIds } },
    data: { shopTagId },
  });

  if (result.count === 0) {
    redirectWith(returnTo, "error", "No matching packages found");
  }

  await writeAuditLog({
    userId: actor.id,
    action: "variants.bulk_tag_set",
    entityType: "Product",
    entityId: productId,
    metadata: {
      count: result.count,
      shopTagId,
      tagLabel,
    },
  });

  revalidatePath(`/mainadmin_panel/products/${productId}`);
  revalidatePath("/mainadmin_panel/products");
  revalidateStorefront(product.slug);
  redirectWith(
    returnTo,
    "saved",
    shopTagId
      ? `Set “${tagLabel}” on ${result.count} package${result.count === 1 ? "" : "s"}`
      : `Cleared section tag on ${result.count} package${result.count === 1 ? "" : "s"}`,
  );
}

export async function createCategory(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/products");
  const name = formString(formData, "name") ?? "";
  if (name.length < 2) redirectWith(returnTo, "error", "Category name is required");

  const slug =
    formString(formData, "slug") ||
    slugify(name);
  if (slug.length < 2) {
    redirectWith(returnTo, "error", "Category slug needs at least 2 letters");
  }

  const maxSort = await prisma.category.aggregate({ _max: { sortOrder: true } });
  const sortOrder = (maxSort._max.sortOrder ?? -1) + 1;

  try {
    await prisma.category.create({
      data: {
        name,
        slug,
        description: formNullableString(formData, "description"),
        isActive: true,
        sortOrder,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      redirectWith(returnTo, "error", "A category with that slug already exists");
    }
    throw error;
  }

  await writeAuditLog({
    userId: actor.id,
    action: "category.created",
    entityType: "Category",
    metadata: { name, slug },
  });

  revalidatePath("/mainadmin_panel/products");
  revalidateStorefront();
  redirectWith(returnTo, "saved", `Category "${name}" created`);
}

export async function updateCategory(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/products");
  const id = formString(formData, "id") ?? "";
  if (!id) redirectWith(returnTo, "error", "Missing category id");

  const name = formString(formData, "name") ?? "";
  if (name.length < 2) redirectWith(returnTo, "error", "Category name is required");

  const slug =
    formString(formData, "slug") ||
    slugify(name);
  if (slug.length < 2) {
    redirectWith(returnTo, "error", "Category slug needs at least 2 letters");
  }

  const sortOrder = formInt(formData, "sortOrder") ?? 0;
  const isActive = formBool(formData, "isActive");

  try {
    await prisma.category.update({
      where: { id },
      data: {
        name,
        slug,
        description: formNullableString(formData, "description"),
        sortOrder,
        isActive,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      redirectWith(returnTo, "error", "A category with that slug already exists");
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      redirectWith(returnTo, "error", "Category not found");
    }
    throw error;
  }

  await writeAuditLog({
    userId: actor.id,
    action: "category.updated",
    entityType: "Category",
    entityId: id,
    metadata: { name, slug, isActive, sortOrder },
  });

  revalidatePath("/mainadmin_panel/products");
  revalidateStorefront();
  redirectWith(returnTo, "saved", `Category "${name}" saved`);
}

export async function deleteCategory(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/products");
  const id = formString(formData, "id") ?? "";
  if (!id) redirectWith(returnTo, "error", "Missing category id");

  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });
  if (!category) redirectWith(returnTo, "error", "Category not found");

  await prisma.$transaction(async (tx) => {
    await tx.product.updateMany({
      where: { categoryId: id },
      data: { categoryId: null },
    });
    await tx.category.delete({ where: { id } });
  });

  await writeAuditLog({
    userId: actor.id,
    action: "category.deleted",
    entityType: "Category",
    entityId: id,
    metadata: {
      name: category.name,
      productCount: category._count.products,
    },
  });

  revalidatePath("/mainadmin_panel/products");
  revalidateStorefront();
  redirectWith(
    returnTo,
    "saved",
    `Category "${category.name}" deleted${
      category._count.products
        ? ` (${category._count.products} products uncategorized)`
        : ""
    }`,
  );
}

/** Quick-assign shop tag from the products list. */
export async function assignProductPackTag(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/products");
  const productId = formString(formData, "productId") ?? "";
  const shopTagId = formString(formData, "shopTagId") ?? null;
  if (!productId) redirectWith(returnTo, "error", "Missing product id");

  let tagLabel: string | null = null;
  if (shopTagId) {
    const tag = await prisma.shopTag.findUnique({
      where: { id: shopTagId },
      select: { id: true, label: true },
    });
    if (!tag) redirectWith(returnTo, "error", "Shop tag not found");
    tagLabel = tag.label;
  }

  const product = await prisma.product.update({
    where: { id: productId },
    data: { shopTagId },
    select: { id: true, name: true, slug: true },
  });

  await writeAuditLog({
    userId: actor.id,
    action: "product.shop_tag_assigned",
    entityType: "Product",
    entityId: product.id,
    metadata: { shopTagId, tagLabel, name: product.name },
  });

  revalidatePath("/mainadmin_panel/products");
  revalidatePath(`/mainadmin_panel/products/${product.id}`);
  revalidatePath("/mainadmin_panel/tags");
  revalidateStorefront(product.slug);
  redirectWith(
    returnTo,
    "saved",
    tagLabel
      ? `Tag set to ${tagLabel} for "${product.name}"`
      : `Tag cleared for "${product.name}"`,
  );
}

export async function createShopTag(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/tags");
  const label = formString(formData, "label") ?? "";
  if (label.length < 2) redirectWith(returnTo, "error", "Tag name is required");

  const key =
    shopTagKeyFromLabel(formString(formData, "key") ?? "", label) ||
    shopTagKeyFromLabel(label);
  if (key.length < 2) {
    redirectWith(returnTo, "error", "Tag key needs at least 2 letters");
  }

  const maxSort = await prisma.shopTag.aggregate({ _max: { sortOrder: true } });
  const sortOrder =
    Number(formString(formData, "sortOrder")) ||
    (maxSort._max.sortOrder ?? -1) + 1;

  try {
    const useCoinArt = formBool(formData, "useCoinArt");
    await prisma.shopTag.create({
      data: {
        key,
        label,
        sortOrder,
        isActive: formBool(formData, "isActive"),
        useCoinArt,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      redirectWith(returnTo, "error", "A tag with that key already exists");
    }
    throw error;
  }

  await writeAuditLog({
    userId: actor.id,
    action: "shop_tag.created",
    entityType: "ShopTag",
    metadata: {
      key,
      label,
      useCoinArt: formBool(formData, "useCoinArt"),
    },
  });

  revalidatePath("/mainadmin_panel/tags");
  revalidatePath("/mainadmin_panel/products");
  revalidateStorefront();
  redirectWith(returnTo, "saved", `Tag "${label}" created`);
}

export async function updateShopTag(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/tags");
  const id = formString(formData, "id") ?? "";
  const label = formString(formData, "label") ?? "";
  if (!id) redirectWith(returnTo, "error", "Missing tag id");
  if (label.length < 2) redirectWith(returnTo, "error", "Tag name is required");

  const key =
    shopTagKeyFromLabel(formString(formData, "key") ?? "", label) ||
    shopTagKeyFromLabel(label);
  if (key.length < 2) {
    redirectWith(returnTo, "error", "Tag key needs at least 2 letters");
  }

  const useCoinArt = formBool(formData, "useCoinArt");

  try {
    await prisma.shopTag.update({
      where: { id },
      data: {
        key,
        label,
        isActive: formBool(formData, "isActive"),
        useCoinArt,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      redirectWith(returnTo, "error", "A tag with that key already exists");
    }
    const missing = error as { code?: string };
    if (missing?.code === "P2025") {
      redirectWith(returnTo, "error", "Shop tag not found");
    }
    throw error;
  }

  await writeAuditLog({
    userId: actor.id,
    action: "shop_tag.updated",
    entityType: "ShopTag",
    entityId: id,
    metadata: { key, label, useCoinArt },
  });

  revalidatePath("/mainadmin_panel/tags");
  revalidatePath("/mainadmin_panel/products");
  revalidateStorefront();
  redirectWith(returnTo, "saved", `Tag "${label}" saved`);
}

/** Persist drag-and-drop shop tag order for storefront filter chips. */
export async function reorderShopTags(orderedIds: string[]) {
  const actor = await requireStrictAdmin();
  const ids = orderedIds.filter((id) => typeof id === "string" && id.length > 0);
  if (!ids.length) return { ok: false as const, error: "No tags to reorder" };

  await prisma.$transaction(
    ids.map((id, index) =>
      prisma.shopTag.update({
        where: { id },
        data: { sortOrder: index },
      }),
    ),
  );

  await writeAuditLog({
    userId: actor.id,
    action: "shop_tag.reordered",
    entityType: "ShopTag",
    metadata: { orderedIds: ids },
  });

  revalidatePath("/mainadmin_panel/tags");
  revalidatePath("/mainadmin_panel/products");
  revalidateStorefront();
  return { ok: true as const };
}

export async function deleteShopTag(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/tags");
  const id = formString(formData, "id") ?? "";
  if (!id) redirectWith(returnTo, "error", "Missing tag id");

  const tag = await prisma.shopTag.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });
  if (!tag) redirectWith(returnTo, "error", "Shop tag not found");

  await prisma.$transaction(async (tx) => {
    await tx.product.updateMany({
      where: { shopTagId: id },
      data: { shopTagId: null },
    });
    await tx.shopTag.delete({ where: { id } });
  });

  await writeAuditLog({
    userId: actor.id,
    action: "shop_tag.deleted",
    entityType: "ShopTag",
    entityId: id,
    metadata: {
      key: tag.key,
      label: tag.label,
      productCount: tag._count.products,
    },
  });

  revalidatePath("/mainadmin_panel/tags");
  revalidatePath("/mainadmin_panel/products");
  revalidateStorefront();
  redirectWith(
    returnTo,
    "saved",
    `Tag "${tag.label}" deleted${
      tag._count.products
        ? ` (${tag._count.products} products set to Auto)`
        : ""
    }`,
  );
}

/** Quick-assign a product to a category from the products list. */
export async function assignProductCategory(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/products");
  const productId = formString(formData, "productId") ?? "";
  const categoryId = formString(formData, "categoryId") ?? null;
  if (!productId) redirectWith(returnTo, "error", "Missing product id");

  if (categoryId) {
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!category) redirectWith(returnTo, "error", "Category not found");
  }

  const product = await prisma.product.update({
    where: { id: productId },
    data: { categoryId },
    select: { id: true, name: true, slug: true },
  });

  await writeAuditLog({
    userId: actor.id,
    action: "product.category_assigned",
    entityType: "Product",
    entityId: product.id,
    metadata: { categoryId, name: product.name },
  });

  revalidatePath("/mainadmin_panel/products");
  revalidatePath(`/mainadmin_panel/products/${product.id}`);
  revalidateStorefront(product.slug);
  redirectWith(
    returnTo,
    "saved",
    categoryId
      ? `Category updated for "${product.name}"`
      : `"${product.name}" uncategorized`,
  );
}

/** Updates an existing variant, or creates one when `variantId` is empty. */
export async function updateVariant(formData: FormData) {
  const actor = await requireStrictAdmin();
  const productId = formString(formData, "productId") ?? "";
  const variantId = formString(formData, "variantId");
  const returnTo = safeReturnPath(formData, `/mainadmin_panel/products/${productId}`);

  const input = parseOrFail(
    variantSchema,
    {
      productId,
      name: formString(formData, "name") ?? "",
      platform: formString(formData, "platform"),
      shopTagId: formString(formData, "shopTagId") || null,
      coinAmount: formInt(formData, "coinAmount") ?? null,
      priceBdt: formInt(formData, "priceBdt"),
      compareAtBdt: formInt(formData, "compareAtBdt") ?? null,
      stock: formInt(formData, "stock") ?? null,
      isAvailable: formBool(formData, "isAvailable"),
      sortOrder: formInt(formData, "sortOrder") ?? 0,
    },
    returnTo,
  );

  if (input.shopTagId) {
    const tag = await prisma.shopTag.findUnique({
      where: { id: input.shopTagId },
      select: { id: true },
    });
    if (!tag) redirectWith(returnTo, "error", "Selected package tag not found");
  }

  if (input.stock !== null && input.stock !== undefined && input.stock < 0) {
    redirectWith(returnTo, "error", "stock: cannot be negative");
  }
  if (input.compareAtBdt && input.compareAtBdt < input.priceBdt) {
    redirectWith(returnTo, "error", "compareAtBdt: must be at least the price");
  }

  const product = await prisma.product.findUnique({
    where: { id: input.productId },
    select: { id: true, slug: true },
  });
  if (!product) redirectWith("/mainadmin_panel/products", "error", "Product not found");

  const existing = variantId
    ? await prisma.productVariant.findFirst({
        where: { id: variantId, productId: input.productId },
        select: {
          id: true,
          imageUrl: true,
          sku: true,
          name: true,
          coinAmount: true,
          platform: true,
        },
      })
    : null;
  if (variantId && !existing) {
    redirectWith(returnTo, "error", "Variant not found");
  }

  let imageUrl: string | null = existing?.imageUrl ?? null;
  try {
    imageUrl = await resolveProductImage(formData, existing?.imageUrl);
  } catch (error) {
    redirectWith(
      returnTo,
      "error",
      error instanceof Error ? error.message : "Package image upload failed",
    );
  }

  const identityChanged =
    !existing ||
    existing.name !== input.name ||
    existing.coinAmount !== (input.coinAmount ?? null) ||
    existing.platform !== input.platform;

  let sku = existing?.sku ?? "";
  if (!existing || identityChanged) {
    const baseSku = buildVariantSku({
      productSlug: product.slug,
      coinAmount: input.coinAmount,
      packageName: input.name,
      platform: input.platform,
    });
    sku = baseSku;
    for (let attempt = 2; attempt <= 20; attempt += 1) {
      const clash = await prisma.productVariant.findFirst({
        where: {
          sku,
          ...(variantId ? { NOT: { id: variantId } } : {}),
        },
        select: { id: true },
      });
      if (!clash) break;
      sku = `${baseSku}-${attempt}`.slice(0, 80);
    }
  }

  let sortOrder = input.sortOrder ?? 0;
  if (!variantId) {
    const maxSort = await prisma.productVariant.aggregate({
      where: { productId: input.productId },
      _max: { sortOrder: true },
    });
    sortOrder = (maxSort._max.sortOrder ?? -1) + 1;
  }

  const { productId: _productId, sku: _ignoredSku, imageUrl: _ignoredImage, ...rest } =
    input;
  void _productId;
  void _ignoredSku;
  void _ignoredImage;
  const fields = { ...rest, sku, sortOrder, imageUrl };

  let saved;
  try {
    if (variantId) {
      saved = await prisma.productVariant.update({
        where: { id: variantId },
        data: fields,
      });
    } else {
      saved = await prisma.productVariant.create({
        data: { ...fields, productId: input.productId },
      });
    }
  } catch (error) {
    if (isUniqueViolation(error)) {
      redirectWith(returnTo, "error", "A variant with that SKU already exists");
    }
    throw error;
  }

  await writeAuditLog({
    userId: actor.id,
    action: variantId ? "variant.updated" : "variant.created",
    entityType: "ProductVariant",
    entityId: saved.id,
    metadata: {
      productId: input.productId,
      sku: saved.sku,
      priceBdt: saved.priceBdt,
      isAvailable: saved.isAvailable,
    },
  });

  revalidatePath(`/mainadmin_panel/products/${input.productId}`);
  revalidatePath("/mainadmin_panel/products");
  revalidateStorefront(product.slug);
  redirectWith(returnTo, "saved", variantId ? "Package saved" : "Package added");
}

/* -------------------------------------------------------------------------- */
/* Coupons                                                                     */
/* -------------------------------------------------------------------------- */

const couponSchema = z
  .object({
    id: z.string().optional(),
    code: z
      .string()
      .min(3)
      .max(40)
      .regex(/^[A-Z0-9_-]+$/, "Code may only use A-Z, 0-9, _ and -"),
    description: z.string().max(200).optional(),
    discountType: z.enum(["PERCENT", "FIXED"]),
    discountValue: z.number().int().positive(),
    minOrderBdt: z.number().int().positive().optional(),
    maxUses: z.number().int().positive().optional(),
    startsAt: z.date().nullable(),
    endsAt: z.date().nullable(),
    isActive: z.boolean(),
  })
  .refine((c) => c.discountType !== "PERCENT" || c.discountValue <= 100, {
    message: "Percent discount cannot exceed 100",
    path: ["discountValue"],
  })
  .refine((c) => !c.startsAt || !c.endsAt || c.endsAt >= c.startsAt, {
    message: "End date must be after start date",
    path: ["endsAt"],
  });

export async function upsertCoupon(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/coupons");

  const startsAt = formDate(formData, "startsAt");
  const endsAt = formDate(formData, "endsAt");
  if (startsAt === undefined || endsAt === undefined) {
    redirectWith(returnTo, "error", "Invalid date");
  }

  const input = parseOrFail(
    couponSchema,
    {
      id: formString(formData, "id"),
      code: (formString(formData, "code") ?? "").toUpperCase(),
      description: formString(formData, "description"),
      discountType: formString(formData, "discountType"),
      discountValue: formInt(formData, "discountValue"),
      minOrderBdt: formInt(formData, "minOrderBdt"),
      maxUses: formInt(formData, "maxUses"),
      startsAt,
      endsAt,
      isActive: formBool(formData, "isActive"),
    },
    returnTo,
  );

  const { id, ...fields } = input;
  const data = {
    ...fields,
    description: fields.description ?? null,
    minOrderBdt: fields.minOrderBdt ?? null,
    maxUses: fields.maxUses ?? null,
  };

  let coupon;
  try {
    coupon = id
      ? await prisma.coupon.update({ where: { id }, data })
      : await prisma.coupon.create({ data });
  } catch (error) {
    if (isUniqueViolation(error)) {
      redirectWith(returnTo, "error", "A coupon with that code already exists");
    }
    throw error;
  }

  await writeAuditLog({
    userId: actor.id,
    action: id ? "coupon.updated" : "coupon.created",
    entityType: "Coupon",
    entityId: coupon.id,
    metadata: { code: coupon.code, isActive: coupon.isActive },
  });

  revalidatePath("/mainadmin_panel/coupons");
  redirectWith(returnTo, "saved", `Coupon ${coupon.code} saved`);
}

/* -------------------------------------------------------------------------- */
/* Content: announcements, FAQs                                                */
/* -------------------------------------------------------------------------- */

const announcementSchema = z
  .object({
    id: z.string().optional(),
    message: z.string().min(3).max(240),
    linkUrl: z.string().max(300).optional(),
    isActive: z.boolean(),
    startsAt: z.date().nullable(),
    endsAt: z.date().nullable(),
  })
  .refine((a) => !a.startsAt || !a.endsAt || a.endsAt >= a.startsAt, {
    message: "End date must be after start date",
    path: ["endsAt"],
  });

export async function upsertAnnouncement(formData: FormData) {
  const actor = await requireAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/content");

  const startsAt = formDate(formData, "startsAt");
  const endsAt = formDate(formData, "endsAt");
  if (startsAt === undefined || endsAt === undefined) {
    redirectWith(returnTo, "error", "Invalid date");
  }

  const input = parseOrFail(
    announcementSchema,
    {
      id: formString(formData, "id"),
      message: formString(formData, "message") ?? "",
      linkUrl: formString(formData, "linkUrl"),
      isActive: formBool(formData, "isActive"),
      startsAt,
      endsAt,
    },
    returnTo,
  );

  if (input.linkUrl && !/^(\/(?!\/)|https?:\/\/)/.test(input.linkUrl)) {
    redirectWith(returnTo, "error", "linkUrl: must start with / or http(s)://");
  }

  const { id, ...fields } = input;
  const data = { ...fields, linkUrl: fields.linkUrl ?? null };
  const record = id
    ? await prisma.announcement.update({ where: { id }, data })
    : await prisma.announcement.create({ data });

  await writeAuditLog({
    userId: actor.id,
    action: id ? "announcement.updated" : "announcement.created",
    entityType: "Announcement",
    entityId: record.id,
  });

  revalidatePath("/mainadmin_panel/content");
  revalidateStorefront();
  redirectWith(returnTo, "saved", "Announcement saved");
}

const faqSchema = z.object({
  id: z.string().optional(),
  question: z.string().min(3).max(240),
  answer: z.string().min(3).max(4000),
  category: z.string().max(60).optional(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
});

export async function upsertFaq(formData: FormData) {
  const actor = await requireAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/content");

  const input = parseOrFail(
    faqSchema,
    {
      id: formString(formData, "id"),
      question: formString(formData, "question") ?? "",
      answer: formString(formData, "answer") ?? "",
      category: formString(formData, "category"),
      sortOrder: formInt(formData, "sortOrder") ?? 0,
      isActive: formBool(formData, "isActive"),
    },
    returnTo,
  );

  const { id, ...fields } = input;
  const data = { ...fields, category: fields.category ?? null };
  const record = id
    ? await prisma.faq.update({ where: { id }, data })
    : await prisma.faq.create({ data });

  await writeAuditLog({
    userId: actor.id,
    action: id ? "faq.updated" : "faq.created",
    entityType: "Faq",
    entityId: record.id,
  });

  revalidatePath("/mainadmin_panel/content");
  revalidateStorefront();
  redirectWith(returnTo, "saved", "FAQ saved");
}

/* -------------------------------------------------------------------------- */
/* Settings                                                                    */
/* -------------------------------------------------------------------------- */

export async function updateSettings(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/settings");

  const current = await getSettings();
  const entries: Record<string, string> = {};
  const changed: string[] = [];

  // Only known setting keys are accepted; arbitrary keys are ignored.
  for (const key of Object.keys(current)) {
    if (!formData.has(key)) continue;
    const raw = formData.get(key);
    if (typeof raw !== "string") continue;
    const value = raw.trim();
    if (value.length > 2000) {
      redirectWith(returnTo, "error", `${key}: too long (max 2000 characters)`);
    }
    if (key.endsWith("_url") && value && !/^https?:\/\//.test(value)) {
      redirectWith(returnTo, "error", `${key}: must start with http:// or https://`);
    }
    if (key === "support_email" && value && !z.string().email().safeParse(value).success) {
      redirectWith(returnTo, "error", "support_email: invalid email address");
    }
    if (key === "brand_name" && !value) {
      redirectWith(returnTo, "error", "brand_name: required");
    }
    entries[key] = value;
    if (value !== current[key]) changed.push(key);
  }

  await setSettings(entries);

  await writeAuditLog({
    userId: actor.id,
    action: "settings.updated",
    entityType: "SiteSetting",
    metadata: { changedKeys: changed },
  });

  revalidatePath("/mainadmin_panel/settings");
  revalidatePath("/mainadmin_panel/payments");
  revalidateStorefront();
  redirectWith(returnTo, "saved", "Settings saved");
}

const PAYMENT_TEXT_KEYS = [
  "manual_bkash_number",
  "manual_nagad_number",
  "manual_bank_details",
  "support_whatsapp",
] as const;

const PAYMENT_TOGGLE_KEYS = Object.values(PAYMENT_ENABLE_KEYS);

/** Edit payment numbers, WhatsApp, and method on/off from Payments page. */
export async function updatePaymentSettings(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/payments");
  const current = await getSettings();
  const entries: Record<string, string> = {};
  const changed: string[] = [];

  for (const key of PAYMENT_TEXT_KEYS) {
    if (!formData.has(key)) continue;
    const raw = formData.get(key);
    if (typeof raw !== "string") continue;
    const value = raw.trim();
    if (value.length > 2000) {
      redirectWith(returnTo, "error", `${key}: too long (max 2000 characters)`);
    }
    entries[key] = value;
    if (value !== (current[key] ?? "")) changed.push(key);
  }

  // Unchecked checkboxes are omitted from FormData — treat missing as off.
  for (const key of PAYMENT_TOGGLE_KEYS) {
    const value = formBool(formData, key) ? "true" : "false";
    entries[key] = value;
    if (value !== (current[key] ?? "")) changed.push(key);
  }

  await setSettings(entries);

  await writeAuditLog({
    userId: actor.id,
    action: "payment_settings.updated",
    entityType: "SiteSetting",
    metadata: { changedKeys: changed },
  });

  revalidatePath("/mainadmin_panel/payments");
  revalidatePath("/mainadmin_panel/settings");
  revalidateStorefront();
  redirectWith(returnTo, "saved", "Payment settings saved");
}

/* -------------------------------------------------------------------------- */
/* SEO & blog                                                                  */
/* -------------------------------------------------------------------------- */

const seoPageSchema = z.object({
  id: z.string().optional(),
  path: z
    .string()
    .min(1)
    .max(200)
    .regex(/^\/[a-zA-Z0-9\-_/]*$/, "Path must start with / and use letters, numbers, - or _"),
  title: z.string().min(2).max(160),
  description: z.string().min(2).max(320),
  keywords: z.string().max(320).optional(),
  ogImage: z.string().max(500).optional(),
  canonical: z.string().max(500).optional(),
  noIndex: z.boolean(),
});

export async function upsertSeoPage(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/seo");

  const input = parseOrFail(
    seoPageSchema,
    {
      id: formString(formData, "id"),
      path: formString(formData, "path") ?? "",
      title: formString(formData, "title") ?? "",
      description: formString(formData, "description") ?? "",
      keywords: formString(formData, "keywords"),
      ogImage: formString(formData, "ogImage"),
      canonical: formString(formData, "canonical"),
      noIndex: formBool(formData, "noIndex"),
    },
    returnTo,
  );

  const { id, ...fields } = input;
  const data = {
    ...fields,
    keywords: fields.keywords ?? null,
    ogImage: fields.ogImage ?? null,
    canonical: fields.canonical ?? null,
  };

  let record;
  try {
    record = id
      ? await prisma.seoPage.update({ where: { id }, data })
      : await prisma.seoPage.create({ data });
  } catch (error) {
    if (isUniqueViolation(error)) {
      redirectWith(returnTo, "error", "SEO settings for that path already exist");
    }
    throw error;
  }

  await writeAuditLog({
    userId: actor.id,
    action: id ? "seo.updated" : "seo.created",
    entityType: "SeoPage",
    entityId: record.id,
    metadata: { path: record.path },
  });

  revalidatePath("/mainadmin_panel/seo");
  revalidateStorefront();
  redirectWith(returnTo, "saved", `SEO for ${record.path} saved`);
}

const blogPostSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(2).max(160),
  slug: z.string().min(2).max(160),
  excerpt: z.string().max(400).optional(),
  content: z.string().min(1).max(50000),
  coverImageUrl: z.string().max(500).optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  seoTitle: z.string().max(160).optional(),
  seoDescription: z.string().max(320).optional(),
});

export async function upsertBlogPost(formData: FormData) {
  const actor = await requireAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/blog");

  const title = formString(formData, "title") ?? "";
  const input = parseOrFail(
    blogPostSchema,
    {
      id: formString(formData, "id"),
      title,
      slug: slugify(formString(formData, "slug") ?? title),
      excerpt: formString(formData, "excerpt"),
      content: formString(formData, "content") ?? "",
      coverImageUrl: formString(formData, "coverImageUrl"),
      status: formString(formData, "status"),
      seoTitle: formString(formData, "seoTitle"),
      seoDescription: formString(formData, "seoDescription"),
    },
    returnTo,
  );

  const { id, ...fields } = input;
  const existing = id
    ? await prisma.blogPost.findUnique({
        where: { id },
        select: { publishedAt: true, sortOrder: true },
      })
    : null;
  if (id && !existing) redirectWith(returnTo, "error", "Post not found");

  let sortOrder = existing?.sortOrder ?? 0;
  if (!id) {
    const maxSort = await prisma.blogPost.aggregate({ _max: { sortOrder: true } });
    sortOrder = (maxSort._max.sortOrder ?? -1) + 1;
  }

  const data = {
    ...fields,
    excerpt: fields.excerpt ?? null,
    coverImageUrl: fields.coverImageUrl ?? null,
    seoTitle: fields.seoTitle ?? null,
    seoDescription: fields.seoDescription ?? null,
    sortOrder,
    publishedAt:
      fields.status === "PUBLISHED" ? (existing?.publishedAt ?? new Date()) : null,
  };

  let record;
  try {
    record = id
      ? await prisma.blogPost.update({ where: { id }, data })
      : await prisma.blogPost.create({ data });
  } catch (error) {
    if (isUniqueViolation(error)) {
      redirectWith(returnTo, "error", "A post with that slug already exists");
    }
    throw error;
  }

  await writeAuditLog({
    userId: actor.id,
    action: id ? "blog.updated" : "blog.created",
    entityType: "BlogPost",
    entityId: record.id,
    metadata: { slug: record.slug, status: record.status },
  });

  revalidatePath("/mainadmin_panel/blog");
  revalidatePath("/blog");
  if (record.slug) revalidatePath(`/blog/${record.slug}`);
  redirectWith(returnTo, "saved", `Post "${record.title}" saved`);
}

export async function deleteBlogPost(formData: FormData) {
  const actor = await requireAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/blog");
  const id = formString(formData, "id") ?? "";
  if (!id) redirectWith(returnTo, "error", "Missing post id");

  const post = await prisma.blogPost.findUnique({
    where: { id },
    select: { id: true, title: true, slug: true },
  });
  if (!post) redirectWith(returnTo, "error", "Post not found");

  await prisma.blogPost.delete({ where: { id } });

  await writeAuditLog({
    userId: actor.id,
    action: "blog.deleted",
    entityType: "BlogPost",
    entityId: id,
    metadata: { title: post.title, slug: post.slug },
  });

  revalidatePath("/mainadmin_panel/blog");
  revalidatePath("/blog");
  revalidatePath(`/blog/${post.slug}`);
  redirectWith(returnTo, "saved", `Post "${post.title}" deleted`);
}

/** Persist drag-and-drop blog post order for the public blog index. */
export async function reorderBlogPosts(orderedIds: string[]) {
  const actor = await requireAdmin();
  const ids = orderedIds.filter((id) => typeof id === "string" && id.length > 0);
  if (!ids.length) return { ok: false as const, error: "No posts to reorder" };

  await prisma.$transaction(
    ids.map((id, index) =>
      prisma.blogPost.update({
        where: { id },
        data: { sortOrder: index },
      }),
    ),
  );

  await writeAuditLog({
    userId: actor.id,
    action: "blog.reordered",
    entityType: "BlogPost",
    metadata: { orderedIds: ids },
  });

  revalidatePath("/mainadmin_panel/blog");
  revalidatePath("/blog");
  return { ok: true as const };
}

/* -------------------------------------------------------------------------- */
/* Navigation menus                                                            */
/* -------------------------------------------------------------------------- */

const navItemSchema = z.object({
  id: z.string().optional(),
  label: z.string().min(1).max(60),
  href: z
    .string()
    .min(1)
    .max(200)
    .refine(
      (value) => value.startsWith("/") || /^https?:\/\//.test(value),
      "Link must start with / or http",
    ),
  badge: z.string().max(20).optional(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
  parentId: z.string().optional(),
});

export async function upsertNavItem(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/menus");

  const input = parseOrFail(
    navItemSchema,
    {
      id: formString(formData, "id"),
      label: formString(formData, "label") ?? "",
      href: formString(formData, "href") ?? "",
      badge: formString(formData, "badge"),
      sortOrder: formInt(formData, "sortOrder") ?? 0,
      isActive: formBool(formData, "isActive"),
      parentId: formString(formData, "parentId"),
    },
    returnTo,
  );

  if (input.parentId) {
    const parent = await prisma.navItem.findUnique({
      where: { id: input.parentId },
      select: { id: true, parentId: true },
    });
    if (!parent || parent.parentId) {
      redirectWith(returnTo, "error", "Submenu can only be added under a top-level menu");
    }
    if (input.id && input.id === input.parentId) {
      redirectWith(returnTo, "error", "A menu cannot be its own parent");
    }
  }

  const { id, ...fields } = input;
  const data = {
    label: fields.label,
    href: fields.href,
    badge: fields.badge ?? null,
    sortOrder: fields.sortOrder,
    isActive: fields.isActive,
    parentId: fields.parentId ?? null,
  };

  const record = id
    ? await prisma.navItem.update({ where: { id }, data })
    : await prisma.navItem.create({ data });

  await writeAuditLog({
    userId: actor.id,
    action: id ? "nav.updated" : "nav.created",
    entityType: "NavItem",
    entityId: record.id,
    metadata: { label: record.label, href: record.href },
  });

  revalidatePath("/mainadmin_panel/menus");
  revalidateStorefront();
  redirectWith(returnTo, "saved", "Menu item saved");
}

export async function deleteNavItem(formData: FormData) {
  const actor = await requireStrictAdmin();
  const returnTo = safeReturnPath(formData, "/mainadmin_panel/menus");
  const id = formString(formData, "id");
  if (!id) redirectWith(returnTo, "error", "Missing menu item");

  await prisma.navItem.delete({ where: { id } });

  await writeAuditLog({
    userId: actor.id,
    action: "nav.deleted",
    entityType: "NavItem",
    entityId: id,
  });

  revalidatePath("/mainadmin_panel/menus");
  revalidateStorefront();
  redirectWith(returnTo, "saved", "Menu item deleted");
}
