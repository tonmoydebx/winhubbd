import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!email || !password) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env");
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.log("NO_USER", email);
    return;
  }

  console.log({
    id: user.id,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    hasHash: Boolean(user.passwordHash),
  });

  const match = user.passwordHash
    ? await bcrypt.compare(password, user.passwordHash)
    : false;
  console.log("passwordMatch", match);

  if (!match || user.role !== "ADMIN" || !user.isActive) {
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.update({
      where: { email },
      data: { passwordHash, role: "ADMIN", isActive: true },
    });
    console.log("RESET_ADMIN_OK");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
