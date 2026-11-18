import { createHash } from "crypto";

export {
  safeCallbackUrl,
  passwordPolicy,
  isStrongPassword,
} from "@/lib/security-shared";

const isProd = process.env.NODE_ENV === "production";

/** True when the deployment should use Secure cookies / HSTS. */
export function useSecureCookies() {
  if (process.env.AUTH_URL?.startsWith("https://")) return true;
  if (process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://")) return true;
  return isProd;
}

/**
 * Best-effort client IP. Prefer the first X-Forwarded-For hop when behind a
 * trusted proxy; fall back to X-Real-IP / unknown.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}

/** Hash IPs before storing in audit/rate-limit logs when desired. */
export function hashIp(ip: string) {
  return createHash("sha256").update(ip).digest("hex").slice(0, 32);
}

/**
 * Reject cross-site state-changing API calls (CSRF defense-in-depth).
 * Auth.js already CSRF-protects its own routes; this covers our JSON APIs.
 */
export function assertSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  if (!host) return !isProd;

  const allowed = new Set<string>();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.AUTH_URL;
  if (site) {
    try {
      allowed.add(new URL(site).host);
    } catch {
      /* ignore */
    }
  }
  allowed.add(host.split(",")[0]!.trim());

  const check = (value: string | null) => {
    if (!value) return false;
    try {
      return allowed.has(new URL(value).host);
    } catch {
      return false;
    }
  };

  if (origin) return check(origin);
  if (referer) return check(referer);

  // Non-browser clients often omit Origin — allow in development only.
  return !isProd;
}
