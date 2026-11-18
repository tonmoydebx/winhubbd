import type { Metadata } from "next";
import { DM_Sans, Noto_Sans_Bengali, Source_Serif_4 } from "next/font/google";
import { CartProvider } from "@/components/cart/cart-provider";
import { AuthSessionProvider } from "@/components/providers/session-provider";
import { SITE_DOMAIN, SITE_NAME, SITE_TAGLINE } from "@/lib/constants";
import { getRequestLocale } from "@/lib/i18n/get-locale";
import { siteUrl } from "@/lib/utils";
import "./globals.css";

const body = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

const display = Source_Serif_4({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

const bengali = Noto_Sans_Bengali({
  variable: "--font-bengali",
  subsets: ["bengali"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `${SITE_NAME} | Game Coin Top-Up Bangladesh`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_TAGLINE,
  openGraph: {
    type: "website",
    locale: "en_BD",
    siteName: SITE_DOMAIN,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getRequestLocale();

  return (
    <html
      lang={locale}
      className={`${body.variable} ${display.variable} ${bengali.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-[family-name:var(--font-body),family-name:var(--font-bengali)]">
        <AuthSessionProvider>
          <CartProvider>{children}</CartProvider>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
