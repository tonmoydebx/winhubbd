import { PrismaClient } from "@prisma/client";
import { existsSync } from "fs";
import path from "path";

const prisma = new PrismaClient();

async function main() {
  const variants = await prisma.productVariant.findMany({
    take: 30,
    include: {
      product: {
        select: {
          name: true,
          imageUrl: true,
          slug: true,
          shopTagId: true,
          shopTag: { select: { key: true, useCoinArt: true } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  for (const v of variants) {
    const src = v.imageUrl || v.product.imageUrl;
    let fileOk: boolean | null = null;
    if (src?.startsWith("/")) {
      fileOk = existsSync(
        path.join(process.cwd(), "public", src.replace(/^\//, "")),
      );
    }
    console.log(
      JSON.stringify({
        name: v.name,
        product: v.product.name,
        tag: v.product.shopTag?.key,
        useCoinArt: v.product.shopTag?.useCoinArt,
        vImg: v.imageUrl,
        pImg: v.product.imageUrl,
        src,
        fileOk,
        external: Boolean(src && /^https?:\/\//i.test(src)),
      }),
    );
  }
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
