import { PrismaClient, PlatformType, ProductStatus, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const packages: Array<{
  coins: number;
  price: number;
  compareAt?: number;
  platforms: PlatformType[];
}> = [
  { coins: 130, price: 160, compareAt: 175, platforms: ["ANDROID", "IOS", "STEAM"] },
  { coins: 300, price: 365, compareAt: 390, platforms: ["ANDROID", "IOS", "STEAM"] },
  { coins: 550, price: 650, compareAt: 690, platforms: ["ANDROID", "IOS", "STEAM"] },
  { coins: 750, price: 880, compareAt: 930, platforms: ["ANDROID", "IOS", "STEAM"] },
  { coins: 1040, price: 1190, compareAt: 1260, platforms: ["ANDROID", "IOS", "STEAM"] },
  { coins: 2130, price: 2430, compareAt: 2550, platforms: ["ANDROID", "IOS", "STEAM"] },
  { coins: 3250, price: 3650, compareAt: 3850, platforms: ["ANDROID", "IOS", "STEAM"] },
  { coins: 5700, price: 5940, compareAt: 6200, platforms: ["ANDROID", "IOS", "STEAM"] },
  { coins: 12800, price: 12690, compareAt: 13200, platforms: ["ANDROID", "IOS", "STEAM"] },
];

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL ?? "admin@winhubbd.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? "ChangeMeAdmin123!";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: Role.ADMIN, passwordHash, isActive: true },
    create: {
      email: adminEmail,
      name: "WinHub BD Admin",
      role: Role.ADMIN,
      passwordHash,
      phone: "+8801700000000",
    },
  });

  const demoCustomerHash = await bcrypt.hash("Customer123!", 12);
  await prisma.user.upsert({
    where: { email: "customer@WinHub BD.shop" },
    update: {},
    create: {
      email: "customer@WinHub BD.shop",
      name: "Demo Customer",
      role: Role.CUSTOMER,
      passwordHash: demoCustomerHash,
      phone: "+8801711111111",
    },
  });

  const category = await prisma.category.upsert({
    where: { slug: "game-top-up" },
    update: { name: "Game Top-Up", isActive: true },
    create: {
      name: "Game Top-Up",
      slug: "game-top-up",
      description: "Authorized gaming top-ups for Bangladesh players.",
      sortOrder: 1,
    },
  });

  await prisma.category.upsert({
    where: { slug: "digital-services" },
    update: {},
    create: {
      name: "Digital Services",
      slug: "digital-services",
      description: "Upcoming digital subscriptions and game services.",
      sortOrder: 2,
    },
  });

  const defaultTags = [
    { key: "PLAYER", label: "Player pack", sortOrder: 0, useCoinArt: false },
    { key: "MANAGER", label: "Manager", sortOrder: 1, useCoinArt: false },
    { key: "COIN", label: "Coin", sortOrder: 2, useCoinArt: true },
  ] as const;

  for (const tag of defaultTags) {
    await prisma.shopTag.upsert({
      where: { key: tag.key },
      update: {
        label: tag.label,
        sortOrder: tag.sortOrder,
        isActive: true,
        useCoinArt: tag.useCoinArt,
      },
      create: { ...tag, isActive: true },
    });
  }

  const coinTag = await prisma.shopTag.findUnique({ where: { key: "COIN" } });

  const product = await prisma.product.upsert({
    where: { slug: "efootball-coins-bd" },
    update: {
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      isBestSeller: true,
      shopTagId: coinTag?.id ?? undefined,
      name: "eFootball Coins",
      shortDescription:
        "Buy eFootball Coins in Bangladesh with BDT pricing and tracked delivery.",
      description: `WinHub BD offers eFootball Coin packages for Bangladesh customers with clear pricing, order tracking, and support.

Delivery starts after payment verification. Provide the account details needed at checkout so we can complete your order.

Platform availability depends on stock. Choose Android, iOS, or Steam where available.`,
      deliveryInfo:
        "Digital delivery after payment verification, using the account details you provide at checkout.",
      estimatedDelivery:
        "Usually 15–60 minutes after payment verification during business hours.",
      seoTitle: "Buy eFootball Coins in Bangladesh | WinHub BD",
      seoDescription:
        "Buy eFootball Coins in Bangladesh with BDT prices, bKash/Nagad payment options, and order tracking.",
      seoKeywords:
        "eFootball Coin Price in BD, Buy eFootball Coins BD, eFootball Coins Bangladesh, eFootball Top Up Bangladesh",
    },
    create: {
      categoryId: category.id,
      shopTagId: coinTag?.id ?? null,
      name: "eFootball Coins",
      slug: "efootball-coins-bd",
      shortDescription:
        "Buy eFootball Coins in Bangladesh with BDT pricing and tracked delivery.",
      description: `WinHub BD offers eFootball Coin packages for Bangladesh customers with clear pricing, order tracking, and support.

Delivery starts after payment verification. Provide the account details needed at checkout so we can complete your order.`,
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      isBestSeller: true,
      deliveryInfo:
        "Digital delivery after payment verification, using the account details you provide at checkout.",
      estimatedDelivery:
        "Usually 15–60 minutes after payment verification during business hours.",
      seoTitle: "Buy eFootball Coins in Bangladesh | WinHub BD",
      seoDescription:
        "Buy eFootball Coins in Bangladesh with transparent BDT prices, bKash/Nagad payment options, and order tracking.",
      seoKeywords:
        "eFootball Coin Price in BD, Buy eFootball Coins BD, eFootball Coins Bangladesh",
      imageUrl: null,
    },
  });

  for (const pack of packages) {
    for (const platform of pack.platforms) {
      const sku = `EF-${pack.coins}-${platform}`;
      await prisma.productVariant.upsert({
        where: { sku },
        update: {
          priceBdt: pack.price,
          compareAtBdt: pack.compareAt ?? null,
          isAvailable: true,
          name: `${pack.coins.toLocaleString("en-BD")} Coins`,
          coinAmount: pack.coins,
          platform,
        },
        create: {
          productId: product.id,
          name: `${pack.coins.toLocaleString("en-BD")} Coins`,
          sku,
          platform,
          coinAmount: pack.coins,
          priceBdt: pack.price,
          compareAtBdt: pack.compareAt ?? null,
          isAvailable: true,
          sortOrder: pack.coins,
        },
      });
    }
  }

  const productFaqs = [
    {
      question: "What details do I need for delivery?",
      answer:
        "At checkout, provide the account details needed to deliver your coins or pack. Wrong details can delay the order.",
    },
    {
      question: "How do I pay in Bangladesh?",
      answer:
        "You can pay via manual bKash or Nagad (submit Transaction ID for verification). Card/API gateways appear only when official merchant credentials are configured.",
    },
    {
      question: "How long does delivery take?",
      answer:
        "Most orders are processed within 15–60 minutes after payment verification during business hours. Exact timing depends on supplier availability.",
    },
    {
      question: "Can I track my order?",
      answer:
        "Yes. Every order receives an order ID and tracking page. Logged-in customers can also view order history in their account.",
    },
  ];

  await prisma.productFaq.deleteMany({ where: { productId: product.id } });
  await prisma.productFaq.createMany({
    data: productFaqs.map((faq, index) => ({
      productId: product.id,
      question: faq.question,
      answer: faq.answer,
      sortOrder: index,
    })),
  });

  await prisma.faq.deleteMany();
  await prisma.faq.createMany({
    data: [
      {
        question: "Is WinHub BD an official Konami store?",
        answer:
          "WinHub BD is an independent Bangladesh gaming commerce platform. We sell digital products through authorized supplier channels configured by the operator. The official eFootball web store is operated by Coda/Codashop.",
        sortOrder: 1,
      },
      {
        question: "What information do you collect at checkout?",
        answer:
          "Contact email, phone number, platform, payment proof for manual payments, and the account details needed to deliver your order.",
        sortOrder: 2,
      },
      {
        question: "Are the listed coin prices final?",
        answer:
          "Prices are managed in the admin dashboard and can change based on supplier cost. The checkout total is always the live catalog price.",
        sortOrder: 3,
      },
      {
        question: "What if my payment is pending verification?",
        answer:
          "Manual bKash/Nagad payments move to Payment Verification until an admin confirms the Transaction ID. You will see status updates on the order tracking page.",
        sortOrder: 4,
      },
    ],
  });

  await prisma.announcement.deleteMany();
  await prisma.announcement.create({
    data: {
      message:
        "Welcome to WinHub BD — transparent BDT pricing for eFootball Coins. Manual bKash & Nagad payments available.",
      isActive: true,
      linkUrl: "/efootball",
    },
  });

  const settings: Record<string, string> = {
    brand_name: "WinHub BD",
    brand_tagline: "Your Gaming Essentials, Delivered.",
    support_email: "support@WinHub BD.shop",
    support_phone: "+8801700000000",
    support_whatsapp: "+8801700000000",
    manual_bkash_number: "01700000000",
    manual_nagad_number: "01700000000",
    manual_bank_details:
      "Bank: Example Bank\nAccount Name: WinHub BD\nAccount No: 0000000000\nBranch: Dhaka",
    delivery_policy_summary: "",
    estimated_delivery:
      "Usually within 15–60 minutes after payment verification (business hours).",
  };

  for (const [key, value] of Object.entries(settings)) {
    await prisma.siteSetting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });
  }

  await prisma.seoPage.upsert({
    where: { path: "/efootball/price" },
    update: {
      canonical: "/efootball/price",
    },
    create: {
      path: "/efootball/price",
      title: "eFootball Coin Price in BD (Bangladesh) | WinHub BD",
      description:
        "Check current eFootball Coin prices in Bangladesh (BDT). Transparent package pricing with order tracking and local payment options.",
      keywords:
        "eFootball Coin Price in BD, eFootball Coin Price Bangladesh, eFootball 130 Coins Price BD, eFootball 300 Coins Price BD",
      canonical: "/efootball/price",
    },
  });

  await prisma.blogPost.upsert({
    where: { slug: "how-to-buy-efootball-coins-in-bangladesh" },
    update: { status: "PUBLISHED" },
    create: {
      title: "How to Buy eFootball Coins in Bangladesh Safely",
      slug: "how-to-buy-efootball-coins-in-bangladesh",
      excerpt:
        "A practical guide to buying eFootball Coins in BD with local payments and tracked delivery.",
      content: `Buying eFootball Coins in Bangladesh should be simple.

## What to look for
- Clear BDT pricing
- Local payment options (bKash / Nagad)
- Order tracking
- Fast delivery after payment check

## WinHub BD checkout flow
1. Choose your coin package and platform
2. Enter contact details and account details needed for delivery
3. Pay with bKash/Nagad (manual verification) or a configured gateway
4. Track your order with the order ID`,
      status: "PUBLISHED",
      publishedAt: new Date(),
      seoTitle: "How to Buy eFootball Coins in Bangladesh Safely",
      seoDescription:
        "Learn how to buy eFootball Coins in Bangladesh with local payments and safe fulfillment practices.",
    },
  });

  await prisma.coupon.upsert({
    where: { code: "WELCOME50" },
    update: { isActive: true },
    create: {
      code: "WELCOME50",
      description: "৳50 off orders over ৳500",
      discountType: "FIXED",
      discountValue: 50,
      minOrderBdt: 500,
      maxUses: 1000,
      isActive: true,
    },
  });

  const navCount = await prisma.navItem.count();
  if (navCount === 0) {
    await prisma.navItem.createMany({
      data: [
        { label: "Shop", href: "/game-top-up", sortOrder: 1 },
        { label: "Offers", href: "/offers", badge: "Sale", sortOrder: 2 },
        { label: "Track", href: "/track-order", sortOrder: 3 },
        { label: "Blog", href: "/blog", sortOrder: 4 },
        { label: "Support", href: "/support", sortOrder: 5 },
      ],
    });
  }

  console.log("Seed complete.");
  console.log(`Admin: ${adminEmail} / ${adminPassword}`);
  console.log("Customer: customer@WinHub BD.shop / Customer123!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
