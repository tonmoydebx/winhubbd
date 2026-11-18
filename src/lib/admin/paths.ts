/** Public admin URL (intentionally non-obvious). Do not change lightly. */
export const ADMIN_BASE = "/mainadmin_panel";

export function adminPath(path = ""): string {
  if (!path || path === "/") return ADMIN_BASE;
  return `${ADMIN_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}
