import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!email || !password || password.length < 10) {
    throw new Error(
      "Set ADMIN_EMAIL and ADMIN_PASSWORD (min 10 chars) in .env",
    );
  }
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      role: Role.ADMIN,
      passwordHash,
      isActive: true,
      name: "Shop Admin",
    },
    create: {
      email,
      name: "Shop Admin",
      role: Role.ADMIN,
      passwordHash,
      isActive: true,
    },
  });

  console.log({
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
