/** Asia/Dhaka has no DST — fixed UTC+6. */

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

function dhakaYmd(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { year: get("year"), month: get("month"), day: get("day") };
}

/** Midnight Asia/Dhaka as a UTC Date. */
export function startOfDhakaDay(date = new Date()) {
  const { year, month, day } = dhakaYmd(date);
  return new Date(Date.UTC(year, month - 1, day) - DHAKA_OFFSET_MS);
}

/** Monday 00:00 Asia/Dhaka for the week containing `date`. */
export function startOfDhakaWeek(date = new Date()) {
  const start = startOfDhakaDay(date);
  // Day of week in Dhaka (0=Sun … 6=Sat)
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    weekday: "short",
  }).format(date);
  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const dow = map[weekday] ?? 1;
  const daysFromMonday = (dow + 6) % 7;
  start.setUTCDate(start.getUTCDate() - daysFromMonday);
  return start;
}

/** 1st of month 00:00 Asia/Dhaka. */
export function startOfDhakaMonth(date = new Date()) {
  const { year, month } = dhakaYmd(date);
  return new Date(Date.UTC(year, month - 1, 1) - DHAKA_OFFSET_MS);
}

export type AuditRange = "day" | "week" | "month" | "all";

export function rangeStart(range: AuditRange, now = new Date()) {
  if (range === "day") return startOfDhakaDay(now);
  if (range === "week") return startOfDhakaWeek(now);
  if (range === "month") return startOfDhakaMonth(now);
  return null;
}
