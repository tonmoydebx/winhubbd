import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "admin@winhubbd.com").toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "ChangeMeAdmin123!";
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      role: Role.ADMIN,
      passwordHash,
      isActive: true,
      name: "WinHub BD Admin",
    },
    create: {
      email,
      name: "WinHub BD Admin",
      role: Role.ADMIN,
      passwordHash,
      phone: "+8801700000000",
      isActive: true,
    },
  });

  console.log({
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  });

  const match = await bcrypt.compare(password, user.passwordHash!);
  console.log("passwordMatch", match);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
