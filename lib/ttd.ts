export type TtdKind = "BREAK" | "SUPRABHATAM";

/**
 * Returns today's date in Asia/Kolkata as YYYY-MM-DD.
 */
export function getTodayIST(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

/**
 * Returns 0 (Sun) .. 6 (Sat) for a YYYY-MM-DD string.
 */
export function getWeekdayForDate(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/**
 * Break Darshan: Monday (1), Friday (5), Saturday (6) disabled.
 * Suprabhatam Darshan: Sunday (0), Friday (5), Saturday (6) disabled.
 */
export function isDisabledWeekday(kind: TtdKind, dateStr: string): boolean {
  const day = getWeekdayForDate(dateStr);
  if (kind === "BREAK") {
    return day === 1 || day === 5 || day === 6;
  }
  return day === 0 || day === 5 || day === 6;
}

export function isPastDateIST(dateStr: string): boolean {
  return dateStr < getTodayIST();
}

export function isDateDisabled(kind: TtdKind, dateStr: string): boolean {
  return isPastDateIST(dateStr) || isDisabledWeekday(kind, dateStr);
}

export function formatDateOnlyDisplay(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
    weekday: "short",
  }).format(dt);
}
