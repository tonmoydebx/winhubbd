import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { supportTicketSchema } from "@/lib/validations";
import { rateLimit } from "@/lib/rate-limit";
import { assertSameOrigin, getClientIp } from "@/lib/security";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limited = rateLimit(`support:${ip}`, 8, 60_000);
  if (!limited.success) {
    return NextResponse.json({ error: "Too many attempts." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = supportTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid support request" }, { status: 400 });
  }

  const session = await auth();
  let orderId: string | undefined;
  if (parsed.data.orderId) {
    const order = await prisma.order.findFirst({
      where: {
        OR: [
          { id: parsed.data.orderId },
          { orderNumber: parsed.data.orderId.toUpperCase() },
        ],
      },
    });
    orderId = order?.id;
  }

  await prisma.supportTicket.create({
    data: {
      userId: session?.user?.id,
      orderId,
      email: parsed.data.email.toLowerCase(),
      subject: parsed.data.subject,
      message: parsed.data.message,
    },
  });

  return NextResponse.json({ ok: true });
}
