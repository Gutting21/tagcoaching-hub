// Pure calculation helpers shared across coach + athlete views.

/** Epley formula for estimated one-rep max. */
export function estimate1RM(weight: number | null, reps: number | null): number | null {
  if (weight == null || reps == null || weight <= 0 || reps <= 0) return null;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

export const MAIN_LIFTS = ["Back Squat", "Bench Press", "Deadlift", "Overhead Press"] as const;

export function formatDate(d: string | Date | null): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export function fullName(first: string, last: string): string {
  return `${first} ${last}`.trim();
}
