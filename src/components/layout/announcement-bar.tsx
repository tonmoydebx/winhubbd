import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { EFOOTBALL_BUY_PATH } from "@/lib/shop/routes";

/** Map retired storefront paths so old DB links stay valid. */
function normalizeAnnouncementHref(href: string) {
  if (href === "/efootball-coins-bd") return EFOOTBALL_BUY_PATH;
  if (href === "/efootball-coin-price-bd") return `${EFOOTBALL_BUY_PATH}/price`;
  return href;
}

export async function AnnouncementBar() {
  const now = new Date();
  const announcements = await prisma.announcement.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const announcement = announcements.find((item) => {
    const started = !item.startsAt || item.startsAt <= now;
    const notEnded = !item.endsAt || item.endsAt >= now;
    return started && notEnded;
  });

  if (!announcement) return null;

  const href = announcement.linkUrl
    ? normalizeAnnouncementHref(announcement.linkUrl)
    : null;

  const inner = (
    <div className="container-shell flex items-start gap-3 py-2.5 sm:items-center">
      <p className="min-w-0 flex-1 text-[12px] font-medium leading-snug text-white sm:text-[13px]">
        <span className="mr-1.5 font-bold">Notice:</span>
        {announcement.message}
      </p>
    </div>
  );

  return (
    <div className="bg-[var(--accent)]">
      {href ? (
        <Link href={href} className="block hover:opacity-95">
          {inner}
        </Link>
      ) : (
        inner
      )}
    </div>
  );
}
