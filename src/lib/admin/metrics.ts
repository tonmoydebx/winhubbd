import { prisma } from "@/lib/prisma";
import {
  startOfDhakaDay,
  startOfDhakaMonth,
  startOfDhakaWeek,
} from "@/lib/dates";

const REVENUE_STATUSES = ["PAID", "PROCESSING", "COMPLETED"] as const;
const PENDING_STATUSES = ["PENDING_PAYMENT", "PAYMENT_VERIFICATION"] as const;

async function periodSnapshot(from: Date | null) {
  const createdWhere = from ? { createdAt: { gte: from } } : {};
  const paidWhere = from
    ? { status: { in: [...REVENUE_STATUSES] }, paidAt: { gte: from } }
    : { status: { in: [...REVENUE_STATUSES] } };

  const [orders, revenue, completed, pending] = await Promise.all([
    prisma.order.count({ where: createdWhere }),
    prisma.order.aggregate({
      _sum: { totalBdt: true },
      _count: { _all: true },
      where: paidWhere,
    }),
    prisma.order.count({
      where: {
        status: "COMPLETED",
        ...(from ? { completedAt: { gte: from } } : {}),
      },
    }),
    prisma.order.count({
      where: {
        status: { in: [...PENDING_STATUSES] },
        ...createdWhere,
      },
    }),
  ]);

  const revenueBdt = revenue._sum.totalBdt ?? 0;
  const paidOrders = revenue._count._all;
  return {
    orders,
    revenueBdt,
    paidOrders,
    completed,
    pending,
    aovBdt: paidOrders > 0 ? Math.round(revenueBdt / paidOrders) : 0,
  };
}

export async function getDashboardAudit() {
  const now = new Date();
  const dayStart = startOfDhakaDay(now);
  const weekStart = startOfDhakaWeek(now);
  const monthStart = startOfDhakaMonth(now);

  const [
    day,
    week,
    month,
    all,
    awaitingPayments,
    totalCustomers,
    activeProducts,
    recentOrders,
    statusBreakdown,
  ] = await Promise.all([
    periodSnapshot(dayStart),
    periodSnapshot(weekStart),
    periodSnapshot(monthStart),
    periodSnapshot(null),
    prisma.payment.count({
      where: { status: "AWAITING_VERIFICATION" },
    }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.product.count({ where: { status: "ACTIVE" } }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        orderNumber: true,
        contactEmail: true,
        totalBdt: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.order.groupBy({
      by: ["status"],
      _count: { _all: true },
      where: { createdAt: { gte: monthStart } },
    }),
  ]);

  return {
    periods: { day, week, month, all },
    awaitingPayments,
    totalCustomers,
    activeProducts,
    recentOrders,
    monthStatusBreakdown: statusBreakdown
      .map((row) => ({
        status: row.status,
        count: row._count._all,
      }))
      .sort((a, b) => b.count - a.count),
  };
}

export type DashboardAudit = Awaited<ReturnType<typeof getDashboardAudit>>;
