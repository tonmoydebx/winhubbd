import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ADMIN_BASE } from "./paths";

export function formString(fd: FormData, key: string): string | undefined {
  const value = fd.get(key);
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

/** Empty string becomes null so Prisma clears optional text fields. */
export function formNullableString(fd: FormData, key: string): string | null {
  const value = fd.get(key);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

/** Returns undefined when empty, NaN-safe (invalid numbers become NaN so zod rejects them). */
export function formInt(fd: FormData, key: string): number | undefined {
  const raw = formString(fd, key);
  if (raw === undefined) return undefined;
  return Number(raw);
}

export function formBool(fd: FormData, key: string): boolean {
  const value = fd.get(key);
  return value === "on" || value === "true" || value === "1";
}

export function formDate(fd: FormData, key: string): Date | null | undefined {
  const raw = formString(fd, key);
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Auto SKU like EF-130-ANDROID from product slug + coins/name + platform. */
export function buildVariantSku({
  productSlug,
  coinAmount,
  packageName,
  platform,
}: {
  productSlug: string;
  coinAmount?: number | null;
  packageName: string;
  platform: string;
}) {
  const skip = new Set(["bd", "coins", "coin", "the", "and", "of", "for"]);
  const first =
    productSlug
      .split("-")
      .map((part) => part.trim())
      .find((part) => part && !skip.has(part)) ?? productSlug.replace(/-/g, "");
  const prefix = first.slice(0, 2).toUpperCase() || "PK";
  const mid =
    coinAmount != null && coinAmount > 0
      ? String(coinAmount)
      : slugify(packageName).replace(/-/g, "").toUpperCase().slice(0, 12) || "PKG";
  const plat = (platform || "ALL").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return `${prefix}-${mid}-${plat || "ALL"}`.slice(0, 80);
}

export function safeReturnPath(fd: FormData, fallback: string) {
  const value = fd.get("returnTo");
  if (
    typeof value === "string" &&
    value.startsWith(ADMIN_BASE) &&
    !value.startsWith("//")
  ) {
    return value.split("?")[0];
  }
  return fallback;
}

export function redirectWith(
  path: string,
  kind: "saved" | "error",
  message: string,
): never {
  const query = new URLSearchParams({ [kind]: message });
  redirect(`${path}?${query.toString()}`);
}

export function dateInputValue(date?: Date | null) {
  if (!date) return "";
  return date.toISOString().slice(0, 10);
}

/** Server-component guard for admin-only (non-support) pages. */
export async function assertStrictAdminPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") {
    redirect(`${ADMIN_BASE}?error=Admin+access+required`);
  }
  return session.user;
}
