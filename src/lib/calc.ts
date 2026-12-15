// Pure calculation helpers shared across coach + athlete views.

/** Epley formula for estimated one-rep max. */
export function estimate1RM(weight: number | null, reps: number | null): number | null {
  if (weight == null || reps == null || weight <= 0 || reps <= 0) return null;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

// Formats whichever of duration/distance applies to a logged set, for
// Time- and Distance-measured exercises (a plank, a sprint) that don't fit
// the weight/reps columns. Returns "—" for a weight/reps/reps-only set.
export function formatTrackedResult(log: { durationSec: number | null; distance: number | null; distanceUnit: string | null }): string {
  if (log.durationSec != null) {
    const m = Math.floor(log.durationSec / 60);
    const s = log.durationSec % 60;
    return m > 0 ? `${m}:${String(s).padStart(2, "0")}` : `${log.durationSec}s`;
  }
  if (log.distance != null) {
    return `${log.distance}${log.distanceUnit ? ` ${log.distanceUnit}` : ""}`;
  }
  return "—";
}

type TrackedLog = {
  weight: number | null;
  reps: number | null;
  durationSec: number | null;
  distance: number | null;
  distanceUnit: string | null;
};

// The best logged performance for a single exercise's history, whatever its
// measurement type: highest est. 1RM for weight/reps, longest duration for
// a Time exercise (a hold/plank), farthest for a Distance exercise, most
// reps for a reps-only one. Used by the athlete's exercise-history lookup,
// which (unlike the fixed-4-lift PR cards) works for any exercise.
export function bestForExercise(logs: TrackedLog[]): string {
  const withWeight = logs.filter((l) => l.weight != null && l.reps != null);
  if (withWeight.length > 0) {
    const best = withWeight.reduce((a, b) => ((estimate1RM(b.weight, b.reps) ?? 0) > (estimate1RM(a.weight, a.reps) ?? 0) ? b : a));
    const est = estimate1RM(best.weight, best.reps);
    return est != null ? `${best.weight} x ${best.reps} (est. 1RM ${est})` : "—";
  }
  const withDuration = logs.filter((l) => l.durationSec != null);
  if (withDuration.length > 0) {
    const best = withDuration.reduce((a, b) => ((b.durationSec ?? 0) > (a.durationSec ?? 0) ? b : a));
    return formatTrackedResult(best);
  }
  const withDistance = logs.filter((l) => l.distance != null);
  if (withDistance.length > 0) {
    const best = withDistance.reduce((a, b) => ((b.distance ?? 0) > (a.distance ?? 0) ? b : a));
    return formatTrackedResult(best);
  }
  const withReps = logs.filter((l) => l.reps != null);
  if (withReps.length > 0) {
    const best = withReps.reduce((a, b) => ((b.reps ?? 0) > (a.reps ?? 0) ? b : a));
    return `${best.reps} reps`;
  }
  return "—";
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

/**
 * Convert a YouTube, Vimeo, or Loom URL into an embeddable iframe src.
 * Falls back to null if the URL doesn't match a known pattern (caller
 * can then render a plain link instead of an iframe).
 */
export function getEmbedUrl(url: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.trim());
    const host = u.hostname.replace(/^www\./, "");

    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = u.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
      const shortsMatch = u.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]+)/);
      if (shortsMatch) return `https://www.youtube.com/embed/${shortsMatch[1]}`;
      return null;
    }
    if (host === "youtu.be") {
      const id = u.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host === "vimeo.com") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }
    if (host === "loom.com") {
      const match = u.pathname.match(/\/share\/([a-zA-Z0-9]+)/);
      return match ? `https://www.loom.com/embed/${match[1]}` : null;
    }
    return null;
  } catch {
    return null;
  }
}
