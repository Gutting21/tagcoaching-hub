// Small date-only helpers for the calendar-based workout builder.
// All dates are plain ISO strings ("YYYY-MM-DD") matching Postgres `date` columns
// and are treated as UTC-normalized to avoid timezone drift in comparisons.

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function parseIsoToUTC(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function isoFromUTC(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDaysIso(iso: string, days: number): string {
  const d = parseIsoToUTC(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return isoFromUTC(d);
}

export function monthLabel(monthIso: string): string {
  const d = parseIsoToUTC(`${monthIso}-01`);
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", timeZone: "UTC" });
}

export function shiftMonth(monthIso: string, delta: number): string {
  const [y, m] = monthIso.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

// Returns ISO date strings covering full Sun-Sat weeks for the given "YYYY-MM" month.
export function getMonthGridDays(monthIso: string): string[] {
  const [y, m] = monthIso.split("-").map(Number);
  const firstOfMonth = new Date(Date.UTC(y, m - 1, 1));
  const lastOfMonth = new Date(Date.UTC(y, m, 0));
  const startDow = firstOfMonth.getUTCDay();
  const gridStart = new Date(firstOfMonth);
  gridStart.setUTCDate(gridStart.getUTCDate() - startDow);
  const endDow = lastOfMonth.getUTCDay();
  const gridEnd = new Date(lastOfMonth);
  gridEnd.setUTCDate(gridEnd.getUTCDate() + (6 - endDow));

  const days: string[] = [];
  const cursor = new Date(gridStart);
  while (cursor.getTime() <= gridEnd.getTime()) {
    days.push(isoFromUTC(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

export function dayOfMonth(iso: string): number {
  return Number(iso.slice(8, 10));
}

export function isSameMonth(iso: string, monthIso: string): boolean {
  return iso.slice(0, 7) === monthIso;
}
