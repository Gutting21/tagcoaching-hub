"use client";

import { useState } from "react";
import { updateExerciseAction } from "@/app/actions";
import { Badge } from "@/components/ui";

export type ExerciseRow = {
  id: number;
  name: string;
  category: string | null;
  muscleGroup: string | null;
  equipment: string | null;
  measurementType: string;
  videoLink: string | null;
  cues: string | null;
};

const MEASUREMENT_OPTIONS = [
  { value: "WEIGHT_REPS", label: "Weight x Reps" },
  { value: "REPS_ONLY", label: "Reps Only" },
  { value: "TIME", label: "Time" },
  { value: "DISTANCE", label: "Distance" },
];

const fieldClass = "w-full rounded border border-slate-200 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-sky-500";
const fieldLabel = "block text-xs text-slate-500 mb-1";

/**
 * Click an exercise's name (or its Edit link) to edit every field of it
 * in place — name, category, muscle group, equipment, measurement type,
 * video link, and coaching cues — like Relay's exercise library.
 */
export function ExerciseTable({ list }: { list: ExerciseRow[] }) {
  const [editingId, setEditingId] = useState<number | null>(null);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
            <th className="px-5 py-2 font-medium">Name</th>
            <th className="px-3 py-2 font-medium">Category</th>
            <th className="px-3 py-2 font-medium">Muscle Group</th>
            <th className="px-3 py-2 font-medium">Equipment</th>
            <th className="px-3 py-2 font-medium">Measurement</th>
            <th className="px-3 py-2 font-medium">Cues</th>
            <th className="px-3 py-2 font-medium">Demo Video</th>
            <th className="px-3 py-2"></th>
          </tr>
        </thead>
        <tbody>
          {list.map((e) =>
            editingId === e.id ? (
              <EditRow key={e.id} exercise={e} onDone={() => setEditingId(null)} />
            ) : (
              <tr key={e.id} className="border-b border-slate-50 last:border-0">
                <td className="px-5 py-2 font-medium text-slate-800">
                  <button type="button" onClick={() => setEditingId(e.id)} className="text-left hover:text-sky-600 hover:underline">
                    {e.name}
                  </button>
                </td>
                <td className="px-3 py-2">
                  <Badge>{e.category}</Badge>
                </td>
                <td className="px-3 py-2 text-slate-600">{e.muscleGroup}</td>
                <td className="px-3 py-2 text-slate-600">{e.equipment}</td>
                <td className="px-3 py-2 text-slate-500">{e.measurementType.replace("_", " ").toLowerCase()}</td>
                <td className="px-3 py-2 text-slate-500 max-w-[220px] truncate" title={e.cues ?? ""}>
                  {e.cues}
                </td>
                <td className="px-3 py-2">
                  {e.videoLink && (
                    <a
                      href={e.videoLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-sky-600 hover:text-sky-700 whitespace-nowrap"
                    >
                      Watch &#8599;
                    </a>
                  )}
                </td>
                <td className="px-3 py-2">
                  <button type="button" onClick={() => setEditingId(e.id)} className="text-xs text-slate-400 hover:text-sky-600">
                    Edit
                  </button>
                </td>
              </tr>
            )
          )}
        </tbody>
      </table>
    </div>
  );
}

function EditRow({ exercise, onDone }: { exercise: ExerciseRow; onDone: () => void }) {
  return (
    <tr className="border-b border-slate-50 last:border-0 bg-sky-50/50">
      <td colSpan={8} className="p-4">
        <form
          action={async (formData: FormData) => {
            await updateExerciseAction(exercise.id, formData);
            onDone();
          }}
          className="grid sm:grid-cols-6 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label className={fieldLabel}>Name</label>
            <input name="name" defaultValue={exercise.name} required className={fieldClass} />
          </div>
          <div>
            <label className={fieldLabel}>Category</label>
            <input name="category" defaultValue={exercise.category ?? ""} className={fieldClass} />
          </div>
          <div>
            <label className={fieldLabel}>Muscle Group</label>
            <input name="muscleGroup" defaultValue={exercise.muscleGroup ?? ""} className={fieldClass} />
          </div>
          <div>
            <label className={fieldLabel}>Equipment</label>
            <input name="equipment" defaultValue={exercise.equipment ?? ""} className={fieldClass} />
          </div>
          <div>
            <label className={fieldLabel}>Measurement</label>
            <select name="measurementType" defaultValue={exercise.measurementType} className={fieldClass}>
              {MEASUREMENT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className={fieldLabel}>Video / Demo Link</label>
            <input name="videoLink" defaultValue={exercise.videoLink ?? ""} className={fieldClass} />
          </div>
          <div className="sm:col-span-3">
            <label className={fieldLabel}>Coaching Cues</label>
            <input name="cues" defaultValue={exercise.cues ?? ""} className={fieldClass} />
          </div>
          <div className="sm:col-span-6 flex items-center gap-3">
            <button type="submit" className="text-sm font-medium text-sky-700 hover:text-sky-800">
              Save
            </button>
            <button type="button" onClick={onDone} className="text-sm text-slate-400 hover:text-slate-600">
              Cancel
            </button>
          </div>
        </form>
      </td>
    </tr>
  );
}
