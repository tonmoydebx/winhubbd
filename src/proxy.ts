import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { ADMIN_BASE } from "@/lib/admin/paths";
import {
  DEFAULT_LOCALE,
  isLocale,
  LOCALES,
  LOCALE_COOKIE,
  type Locale,
} from "@/lib/i18n/config";
import { LOCALE_HEADER } from "@/lib/i18n/get-locale";
import { safeCallbackUrl, useSecureCookies } from "@/lib/security";

function preferredLocale(request: NextRequest): Locale {
  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  if (isLocale(cookie)) return cookie;

  const accept = request.headers.get("accept-language")?.toLowerCase() ?? "";
  if (accept.includes("bn") || accept.includes("bengali")) return "bn";
  return DEFAULT_LOCALE;
}

function withLocaleHeaders(request: NextRequest, locale: Locale) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(LOCALE_HEADER, locale);
  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: useSecureCookies(),
    httpOnly: false,
  });
  return response;
}

function securityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()",
  );
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("X-DNS-Prefetch-Control", "off");
  if (useSecureCookies()) {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload",
    );
  }
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Legacy admin URL → current admin base
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const target = pathname.replace(/^\/admin/, ADMIN_BASE);
    return securityHeaders(
      NextResponse.redirect(new URL(target, request.url)),
    );
  }

  if (pathname.startsWith(ADMIN_BASE)) {
    const token = await getToken({
      req: request,
      secret: process.env.AUTH_SECRET,
      secureCookie: useSecureCookies(),
    });

    if (!token?.id) {
      const login = new URL("/login", request.url);
      const callback = safeCallbackUrl(pathname, ADMIN_BASE);
      login.searchParams.set("callbackUrl", callback);
      return securityHeaders(NextResponse.redirect(login));
    }

    const role = token.role as string | undefined;
    if (role !== "ADMIN" && role !== "SUPPORT") {
      return securityHeaders(
        NextResponse.redirect(new URL("/account", request.url)),
      );
    }

    return securityHeaders(NextResponse.next());
  }

  // Skip API + well-known technical routes (no locale prefix).
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt" ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const pathnameHasLocale = LOCALES.some(
    (locale) =>
      pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );

  if (pathnameHasLocale) {
    const locale = pathname.split("/")[1];
    if (!isLocale(locale)) return securityHeaders(NextResponse.next());
    return securityHeaders(withLocaleHeaders(request, locale));
  }

  // Redirect bare shop paths into /en or /bn.
  const locale = preferredLocale(request);
  const url = request.nextUrl.clone();
  url.pathname =
    pathname === "/" ? `/${locale}` : `/${locale}${pathname}`;
  return securityHeaders(NextResponse.redirect(url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\..*).*)"],
};
