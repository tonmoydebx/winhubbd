/**
 * Browser-safe security helpers (no Node built-ins).
 * Import from here in Client Components.
 */

/**
 * Only allow same-origin relative callback paths (blocks open redirects).
 * Rejects protocol-relative URLs and external hosts.
 */
export function safeCallbackUrl(
  raw: string | null | undefined,
  fallback = "/account",
): string {
  if (!raw) return fallback;
  let value = raw.trim();
  try {
    if (value.startsWith("http://") || value.startsWith("https://")) {
      const url = new URL(value);
      value = `${url.pathname}${url.search}`;
    }
  } catch {
    return fallback;
  }

  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  if (value.includes("..")) return fallback;
  return value;
}

/** Password policy shared by register / future reset flows. */
export const passwordPolicy = {
  min: 8,
  max: 72,
  pattern: /^(?=.*[A-Za-z])(?=.*\d).+$/,
  message: "Password must be 8–72 chars and include a letter and a number.",
};

export function isStrongPassword(password: string) {
  return (
    password.length >= passwordPolicy.min &&
    password.length <= passwordPolicy.max &&
    passwordPolicy.pattern.test(password)
  );
}
