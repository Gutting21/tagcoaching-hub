"use client";

import { useState } from "react";
import { addTrainingLogAction } from "@/app/actions";
import { inputClass, labelClass, buttonPrimary } from "@/components/ui";

export type LoggableExercise = { id: number; name: string; measurementType: string };

/**
 * The "log a set for any exercise" form, shared by the coach's client page
 * and the athlete's own training log. Which fields it shows (weight+reps,
 * reps only, duration, or distance+unit) follows the selected exercise's
 * measurement type, like Relay — instead of always asking for weight/reps
 * even for a plank or a sprint.
 */
export function LogSetForm({
  clientId,
  exercisesList,
  defaultDate,
}: {
  clientId: number;
  exercisesList: LoggableExercise[];
  defaultDate: string;
}) {
  const [exerciseId, setExerciseId] = useState<number | undefined>(exercisesList[0]?.id);
  const selected = exercisesList.find((e) => e.id === exerciseId);
  const type = selected?.measurementType ?? "WEIGHT_REPS";

  return (
    <form action={addTrainingLogAction.bind(null, clientId)} className="grid sm:grid-cols-6 gap-3 items-end">
      <div className="sm:col-span-2">
        <label className={labelClass}>Exercise</label>
        <select
          name="exerciseId"
          required
          value={exerciseId}
          onChange={(e) => setExerciseId(Number(e.target.value))}
          className={inputClass}
        >
          {exercisesList.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelClass}>Date</label>
        <input name="date" type="date" required defaultValue={defaultDate} className={inputClass} />
      </div>
      <div>
        <label className={labelClass}>Set #</label>
        <input name="setNumber" type="number" min={1} defaultValue={1} required className={inputClass} />
      </div>

      {type === "WEIGHT_REPS" && (
        <>
          <div>
            <label className={labelClass}>Weight</label>
            <input name="weight" type="number" step="0.5" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Reps</label>
            <input name="reps" type="number" className={inputClass} />
          </div>
        </>
      )}
      {type === "REPS_ONLY" && (
        <div>
          <label className={labelClass}>Reps</label>
          <input name="reps" type="number" className={inputClass} />
        </div>
      )}
      {type === "TIME" && (
        <div>
          <label className={labelClass}>Duration (sec)</label>
          <input name="durationSec" type="number" min={0} className={inputClass} />
        </div>
      )}
      {type === "DISTANCE" && (
        <>
          <div>
            <label className={labelClass}>Distance</label>
            <input name="distance" type="number" step="0.01" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Unit</label>
            <select name="distanceUnit" defaultValue="m" className={inputClass}>
              <option value="m">meters</option>
              <option value="yd">yards</option>
              <option value="mi">miles</option>
              <option value="km">km</option>
            </select>
          </div>
        </>
      )}

      <div>
        <label className={labelClass}>RPE</label>
        <input name="rpe" type="number" step="0.5" className={inputClass} />
      </div>
      <div className="sm:col-span-2">
        <label className={labelClass}>Notes</label>
        <input name="notes" className={inputClass} />
      </div>
      <button type="submit" className={buttonPrimary}>
        Add Set
      </button>
    </form>
  );
}
