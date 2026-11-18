import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, getClientIp } from "@/lib/security";

const schema = z.object({
  email: z.string().email().max(160),
});

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limited = rateLimit(`forgot:${ip}`, 5, 60_000);
  // Always return ok to avoid email enumeration (A01/A07).
  if (!limited.success) {
    return NextResponse.json({ ok: true });
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: true });

  const email = parsed.data.email.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    const token = nanoid(48);
    const expires = new Date(Date.now() + 1000 * 60 * 30); // 30 minutes
    await prisma.passwordResetToken.create({
      data: { email, token, expires },
    });
    // Production: send email via configured provider.
    // Development only: never log tokens in production.
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[password-reset] ${email} => ${process.env.NEXT_PUBLIC_SITE_URL}/reset-password?token=${token}`,
      );
    }
  }

  return NextResponse.json({ ok: true });
}
