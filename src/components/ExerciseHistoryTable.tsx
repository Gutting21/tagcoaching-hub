"use client";

import { useMemo, useState } from "react";
import { estimate1RM, formatDate, formatTrackedResult, bestForExercise } from "@/lib/calc";

export type HistoryLogRow = {
  id: number;
  date: string | Date;
  exerciseId: number;
  exerciseName: string;
  setNumber: number;
  weight: number | null;
  reps: number | null;
  durationSec: number | null;
  distance: number | null;
  distanceUnit: string | null;
  rpe: number | null;
  notes: string | null;
};

/**
 * Lets a client look up their history for one specific exercise — pick it
 * from a dropdown (only exercises they've actually logged) to filter the
 * table down and see a "personal best" for it, instead of scrolling the
 * full mixed log. Filtering happens client-side since all logs are already
 * fetched, so it's instant with no extra request.
 */
export function ExerciseHistoryTable({ logs }: { logs: HistoryLogRow[] }) {
  const [exerciseId, setExerciseId] = useState<number | "all">("all");

  const exerciseOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const l of logs) if (!map.has(l.exerciseId)) map.set(l.exerciseId, l.exerciseName);
    return [...map.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [logs]);

  const filtered = exerciseId === "all" ? logs : logs.filter((l) => l.exerciseId === exerciseId);
  const best = exerciseId !== "all" && filtered.length > 0 ? bestForExercise(filtered) : null;

  return (
    <div className="space-y-3">
      <div className="px-5 pt-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs text-slate-500 mb-1">Exercise</label>
          <select
            value={exerciseId}
            onChange={(e) => setExerciseId(e.target.value === "all" ? "all" : Number(e.target.value))}
            className="rounded border border-slate-200 px-2 py-1.5 text-sm min-w-[200px] focus:outline-none focus:ring-1 focus:ring-sky-500"
          >
            <option value="all">All Exercises</option>
            {exerciseOptions.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </div>
        {best && (
          <p className="text-sm text-slate-600">
            <span className="font-medium text-slate-900">Personal best:</span> {best}
            <span className="text-slate-400"> · {filtered.length} set{filtered.length === 1 ? "" : "s"} logged</span>
          </p>
        )}
      </div>
      <div className="overflow-x-auto max-h-[32rem] overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white">
            <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
              <th className="px-5 py-2 font-medium">Date</th>
              <th className="px-3 py-2 font-medium">Exercise</th>
              <th className="px-3 py-2 font-medium">Set</th>
              <th className="px-3 py-2 font-medium">Weight</th>
              <th className="px-3 py-2 font-medium">Reps</th>
              <th className="px-3 py-2 font-medium">Time / Distance</th>
              <th className="px-3 py-2 font-medium">RPE</th>
              <th className="px-3 py-2 font-medium">Est. 1RM</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-6 text-center text-sm text-slate-400 italic">
                  No sets logged for this exercise yet.
                </td>
              </tr>
            ) : (
              filtered.map((log) => (
                <tr key={log.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-5 py-2 text-slate-700">{formatDate(log.date)}</td>
                  <td className="px-3 py-2 text-slate-700">{log.exerciseName}</td>
                  <td className="px-3 py-2 text-slate-500">{log.setNumber}</td>
                  <td className="px-3 py-2 text-slate-700">{log.weight ?? "—"}</td>
                  <td className="px-3 py-2 text-slate-700">{log.reps ?? "—"}</td>
                  <td className="px-3 py-2 text-slate-700">{formatTrackedResult(log)}</td>
                  <td className="px-3 py-2 text-slate-500">{log.rpe ?? "—"}</td>
                  <td className="px-3 py-2 text-slate-700">{estimate1RM(log.weight, log.reps) ?? "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
