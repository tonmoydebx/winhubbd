import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { getStoreNav } from "@/lib/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getSettings } from "@/lib/settings";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { FloatingHelp } from "@/components/layout/floating-help";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { OrganizationJsonLd } from "@/components/seo/organization-json-ld";

// Shop pages need request-time DB/auth — do not prerender against DB during Docker build.
export const dynamic = "force-dynamic";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const locale = localeParam;

  const [session, navItems, settings] = await Promise.all([
    auth(),
    getStoreNav(),
    getSettings(),
  ]);

  const whatsappUrl = buildWhatsAppLink(
    settings.support_whatsapp,
    "Hello WinHub BD, I need help with top-up.",
  );

  return (
    <LocaleProvider locale={locale}>
      <OrganizationJsonLd />
      <AnnouncementBar />
      <SiteHeader
        userName={session?.user?.name ?? session?.user?.email}
        navItems={navItems}
      />
      <div className="flex-1">{children}</div>
      <SiteFooter />
      <CartDrawer />
      <FloatingHelp whatsappUrl={whatsappUrl} />
    </LocaleProvider>
  );
}
