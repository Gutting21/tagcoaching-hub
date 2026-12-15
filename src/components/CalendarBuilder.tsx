"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, buttonSecondary, inputClass } from "@/components/ui";
import { todayIso, shiftMonth, monthLabel, getMonthGridDays, isSameMonth, dayOfMonth } from "@/lib/calendar";
import {
  addWorkoutBlockAction,
  deleteWorkoutExerciseAction,
  renameWorkoutBlockAction,
  deleteWorkoutBlockAction,
  rescheduleWorkoutAction,
  moveWorkoutExerciseAction,
  quickAddExerciseAction,
  quickAddExerciseToBlockAction,
  updateWorkoutTitleAction,
} from "@/app/actions";

const WEEKDAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export type DayExercise = {
  id: number;
  exerciseId: number;
  exerciseName: string;
  sets: number;
  reps: string;
  load: string | null;
  targetRpe: string | null;
  restSec: number | null;
  notes: string | null;
};
export type DayBlock = { id: number; name: string | null; exercises: DayExercise[] };
export type DayData = { workoutId: number; title: string | null; blocks: DayBlock[] };

function blockLetter(i: number) {
  return String.fromCharCode(65 + i);
}

function readPayload(e: React.DragEvent): any | null {
  try {
    const raw = e.dataTransfer.getData("application/json");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Build right in the calendar — like CoachRx/Relay: every day shows its
 * actual blocks/exercises inline (no click-through to a separate page to
 * see or build a workout), and a day's workout, or any single exercise, can
 * be dragged onto another day to reschedule/move it. Dragging an exercise
 * onto an existing block pairs it in (a superset); dropping it on a
 * specific exercise row reorders it right there. An optional Exercise
 * Library strip lets you drag a new exercise straight onto a day.
 *
 * Drag-and-drop here uses the plain HTML5 drag API (no extra dependency) —
 * it's desktop-browser only, which fits how programs actually get built.
 */
export function CalendarBuilder({
  programId,
  month,
  basePath,
  dayEditorBase,
  backParam,
  days,
  exercisesList,
}: {
  programId: number;
  month: string;
  basePath: string;
  dayEditorBase: string;
  backParam?: string;
  days: Record<string, DayData | undefined>;
  exercisesList: { id: number; name: string }[];
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [addingDay, setAddingDay] = useState<string | null>(null);

  const today = todayIso();
  const gridDays = getMonthGridDays(month);
  const weeks: string[][] = [];
  for (let i = 0; i < gridDays.length; i += 7) weeks.push(gridDays.slice(i, i + 7));

  function refresh() {
    router.refresh();
  }

  function dragPayload(e: React.DragEvent, payload: Record<string, unknown>) {
    e.dataTransfer.setData("application/json", JSON.stringify(payload));
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDropOnDay(e: React.DragEvent, iso: string) {
    e.preventDefault();
    const p = readPayload(e);
    if (!p) return;
    startTransition(async () => {
      if (p.type === "workout" && p.workoutId && p.date !== iso) {
        await rescheduleWorkoutAction(p.workoutId, programId, iso);
      } else if (p.type === "library") {
        await quickAddExerciseAction(programId, iso, p.exerciseId);
      } else if (p.type === "exercise") {
        await moveWorkoutExerciseAction(p.exerciseId, programId, { date: iso });
      }
      refresh();
    });
  }

  function handleDropOnBlock(e: React.DragEvent, blockId: number) {
    e.preventDefault();
    const p = readPayload(e);
    if (!p || (p.type !== "library" && p.type !== "exercise")) return;
    e.stopPropagation();
    startTransition(async () => {
      if (p.type === "library") {
        await quickAddExerciseToBlockAction(blockId, programId, p.exerciseId);
      } else {
        await moveWorkoutExerciseAction(p.exerciseId, programId, { blockId });
      }
      refresh();
    });
  }

  function handleDropOnExerciseRow(e: React.DragEvent, blockId: number, beforeExerciseId: number) {
    e.preventDefault();
    const p = readPayload(e);
    if (!p || (p.type !== "library" && p.type !== "exercise")) return;
    if (p.type === "exercise" && p.exerciseId === beforeExerciseId) return;
    e.stopPropagation();
    startTransition(async () => {
      if (p.type === "library") {
        await quickAddExerciseToBlockAction(blockId, programId, p.exerciseId);
      } else {
        await moveWorkoutExerciseAction(p.exerciseId, programId, { blockId, beforeExerciseId });
      }
      refresh();
    });
  }

  const filteredExercises = exercisesList.filter((e) => e.name.toLowerCase().includes(search.toLowerCase()));
  const dayHref = (iso: string) => `${dayEditorBase}?date=${iso}${backParam ? `&back=${encodeURIComponent(backParam)}` : ""}`;

  return (
    <Card>
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 flex-wrap gap-2">
        <Link href={`${basePath}?month=${shiftMonth(month, -1)}`} className={buttonSecondary}>
          ← Prev
        </Link>
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-slate-900">{monthLabel(month)}</h2>
          <Link href={`${basePath}?month=${today.slice(0, 7)}`} className="text-xs text-sky-600 hover:text-sky-700">
            Today
          </Link>
          <button type="button" onClick={() => setLibraryOpen((v) => !v)} className={buttonSecondary}>
            {libraryOpen ? "Hide" : "Show"} Exercise Library
          </button>
        </div>
        <Link href={`${basePath}?month=${shiftMonth(month, 1)}`} className={buttonSecondary}>
          Next →
        </Link>
      </div>

      {libraryOpen && (
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/60">
          <p className="text-xs text-slate-500 mb-2">Drag an exercise onto any day — or onto an existing block to pair it in as a superset.</p>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search exercises…" className={`${inputClass} max-w-xs mb-3`} />
          <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
            {filteredExercises.map((ex) => (
              <div
                key={ex.id}
                draggable
                onDragStart={(e) => dragPayload(e, { type: "library", exerciseId: ex.id })}
                className="text-xs bg-white border border-slate-200 rounded-full px-3 py-1 cursor-grab active:cursor-grabbing hover:border-sky-300 hover:text-sky-700"
              >
                {ex.name}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-7 text-xs font-medium text-slate-500 border-b border-slate-100">
        {WEEKDAY_HEADERS.map((d) => (
          <div key={d} className="px-2 py-2 text-center">
            {d}
          </div>
        ))}
      </div>

      <div className="divide-y divide-slate-100">
        {weeks.map((week, wi) => (
          <div key={wi} className="grid grid-cols-7 divide-x divide-slate-100 items-stretch">
            {week.map((iso) => {
              const day = days[iso];
              const inMonth = isSameMonth(iso, month);
              const isToday = iso === today;
              const blocks = day?.blocks ?? [];
              const isAdding = addingDay === iso;
              return (
                <div
                  key={iso}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDropOnDay(e, iso)}
                  className={`min-h-[96px] p-2 flex flex-col gap-1.5 text-xs ${inMonth ? "bg-white" : "bg-slate-50"}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`w-fit ${
                        isToday
                          ? "inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-600 text-white"
                          : inMonth
                          ? "text-slate-600"
                          : "text-slate-300"
                      }`}
                    >
                      {dayOfMonth(iso)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {day && (
                        <span
                          draggable
                          onDragStart={(e) => dragPayload(e, { type: "workout", workoutId: day.workoutId, date: iso })}
                          title="Drag to move this day's workout"
                          className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500 select-none"
                        >
                          ⠿
                        </span>
                      )}
                      <Link href={dayHref(iso)} title="Open full day editor" className="text-slate-300 hover:text-sky-600 select-none">
                        ✎
                      </Link>
                    </div>
                  </div>

                  <form action={updateWorkoutTitleAction.bind(null, programId, iso)} className="flex items-center gap-1">
                    <input
                      name="title"
                      defaultValue={day?.title ?? ""}
                      placeholder="Day name (optional)"
                      className="text-[11px] font-semibold text-slate-700 bg-transparent border-b border-transparent hover:border-slate-200 focus:border-sky-400 focus:outline-none w-full min-w-0"
                    />
                    <button type="submit" className="text-[9px] text-slate-300 hover:text-slate-600 shrink-0">
                      ✓
                    </button>
                  </form>

                  {blocks.map((block, bi) => {
                    const letter = blockLetter(bi);
                    const isSuperset = block.exercises.length > 1;
                    return (
                      <div
                        key={block.id}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => handleDropOnBlock(e, block.id)}
                        className="rounded-md border border-slate-100 bg-slate-50/70 p-1.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1 min-w-0 flex-1">
                            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded bg-slate-200 text-[10px] font-semibold text-slate-600">
                              {letter}
                            </span>
                            <form action={renameWorkoutBlockAction.bind(null, block.id, programId)} className="flex items-center gap-1 min-w-0">
                              <input
                                name="name"
                                defaultValue={block.name ?? ""}
                                placeholder={isSuperset ? "Superset name" : "Block name"}
                                className="text-[11px] font-medium text-slate-700 bg-transparent border-b border-transparent hover:border-slate-200 focus:border-sky-400 focus:outline-none w-16 min-w-0"
                              />
                              <button type="submit" className="text-[9px] text-slate-300 hover:text-slate-600 shrink-0">
                                ✓
                              </button>
                            </form>
                            {isSuperset && (
                              <span className="text-[9px] font-medium text-sky-700 bg-sky-50 rounded-full px-1.5 shrink-0">SS</span>
                            )}
                          </div>
                          <form action={deleteWorkoutBlockAction.bind(null, block.id, programId)}>
                            <button className="text-[10px] text-slate-300 hover:text-red-500">✕</button>
                          </form>
                        </div>
                        {block.exercises.map((ex, ei) => (
                          <div
                            key={ex.id}
                            draggable
                            onDragStart={(e) => dragPayload(e, { type: "exercise", exerciseId: ex.id, blockId: block.id })}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => handleDropOnExerciseRow(e, block.id, ex.id)}
                            className="flex items-center justify-between gap-1 bg-white rounded px-1.5 py-1 cursor-grab active:cursor-grabbing border border-transparent hover:border-sky-200"
                          >
                            <span className="truncate">
                              {isSuperset && <span className="text-slate-400 mr-1">{letter}{ei + 1}</span>}
                              {ex.exerciseName}
                              <span className="text-slate-400"> · {ex.sets}×{ex.reps}</span>
                            </span>
                            <form action={deleteWorkoutExerciseAction.bind(null, ex.id, programId)}>
                              <button className="text-[10px] text-slate-300 hover:text-red-500">✕</button>
                            </form>
                          </div>
                        ))}
                      </div>
                    );
                  })}

                  {isAdding ? (
                    <form
                      action={addWorkoutBlockAction.bind(null, programId, iso)}
                      className="space-y-1 bg-sky-50/60 rounded-md p-1.5 border border-sky-100"
                    >
                      <input name="blockName" placeholder="Block name (optional)" className="w-full text-[11px] border border-slate-200 rounded px-1.5 py-1" />
                      <select name="exerciseId" required className="w-full text-[11px] border border-slate-200 rounded px-1.5 py-1">
                        {exercisesList.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.name}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-1">
                        <input name="sets" type="number" min={1} defaultValue={3} required className="w-10 text-[11px] border border-slate-200 rounded px-1 py-1" />
                        <input name="reps" defaultValue="8" required className="w-12 text-[11px] border border-slate-200 rounded px-1 py-1" />
                      </div>
                      <div className="flex items-center gap-2 pt-0.5">
                        <button type="submit" className="text-[11px] text-sky-700 font-medium">
                          Add
                        </button>
                        <button type="button" onClick={() => setAddingDay(null)} className="text-[11px] text-slate-400">
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button type="button" onClick={() => setAddingDay(iso)} className="text-[11px] text-sky-600 hover:text-sky-700 text-left">
                      {blocks.length === 0 ? "+ Add Exercise" : "+ Add Block"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </Card>
  );
}
