import { z } from "zod";
import { passwordPolicy } from "@/lib/security-shared";

const passwordSchema = z
  .string()
  .min(passwordPolicy.min)
  .max(passwordPolicy.max)
  .regex(passwordPolicy.pattern, passwordPolicy.message);

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(160),
  phone: z
    .string()
    .min(10)
    .max(20)
    .regex(/^[0-9+\-\s]+$/, "Invalid phone number"),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(8).max(72),
});

export const checkoutSchema = z.object({
  contactEmail: z.string().email(),
  contactPhone: z
    .string()
    .min(10)
    .max(20)
    .regex(/^[0-9+\-\s]+$/),
  deliveryPlatform: z.enum(["ANDROID", "IOS", "STEAM"]),
  customerNote: z.string().max(500).optional(),
  couponCode: z.string().max(40).optional(),
  paymentMethod: z.enum([
    "MANUAL_BKASH",
    "MANUAL_NAGAD",
    "MANUAL_BANK",
    "SSLCOMMERZ",
    "BKASH_API",
  ]),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(10),
      }),
    )
    .min(1),
});

export const manualPaymentSchema = z.object({
  orderId: z.string().min(1),
  senderNumber: z.string().min(10).max(20),
  transactionId: z.string().min(5).max(64),
  manualNote: z.string().max(300).optional(),
  /** Guest proof submission must include the checkout tracking token. */
  trackingToken: z.string().min(10).max(80).optional(),
});

export const switchPaymentMethodSchema = z.object({
  orderId: z.string().min(1),
  paymentMethod: z.enum(["MANUAL_BKASH", "MANUAL_NAGAD", "MANUAL_BANK"]),
  trackingToken: z.string().min(10).max(80).optional(),
});

export const supportTicketSchema = z.object({
  email: z.string().email(),
  subject: z.string().min(4).max(120),
  message: z.string().min(10).max(2000),
  orderId: z.string().optional(),
});

export const productSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().min(2).max(140),
  shortDescription: z.string().max(280).optional().nullable(),
  description: z.string().max(10000).optional(),
  categoryId: z.string().optional().nullable(),
  shopTagId: z.string().optional().nullable(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  isFeatured: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  deliveryInfo: z.string().max(1000).optional(),
  estimatedDelivery: z.string().max(200).optional().nullable(),
  seoTitle: z.string().max(160).optional(),
  seoDescription: z.string().max(320).optional(),
  seoKeywords: z.string().max(320).optional(),
});

export const variantSchema = z.object({
  productId: z.string(),
  name: z.string().min(1).max(120),
  sku: z.string().min(2).max(80).optional(),
  platform: z.enum(["ANDROID", "IOS", "STEAM", "ALL"]),
  shopTagId: z.string().optional().nullable(),
  coinAmount: z.number().int().positive().optional().nullable(),
  priceBdt: z.number().int().positive(),
  compareAtBdt: z.number().int().positive().optional().nullable(),
  stock: z.number().int().optional().nullable(),
  isAvailable: z.boolean(),
  sortOrder: z.number().int().optional(),
  imageUrl: z.string().max(500).optional().nullable(),
});
