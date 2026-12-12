import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/session";
import { getWorkoutForDate, getExercises, getPrograms } from "@/lib/queries";
import {
  addWorkoutBlockAction,
  addWorkoutExerciseAction,
  deleteWorkoutExerciseAction,
  renameWorkoutBlockAction,
  deleteWorkoutBlockAction,
  updateWorkoutTitleAction,
  deleteWorkoutAction,
} from "@/app/actions";
import { Card, CardHeader, EmptyState, inputClass, labelClass, buttonPrimary, buttonSecondary } from "@/components/ui";
import { formatDate } from "@/lib/calc";

function blockLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

export default async function WorkoutDayPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string; back?: string }>;
}) {
  const { id } = await params;
  const programId = Number(id);
  await requireSession("COACH");
  const { date, back } = await searchParams;
  if (!date) notFound();
  const programsList = await getPrograms();
  const program = programsList.find((p) => p.id === programId);
  if (!program) notFound();
  const workout = await getWorkoutForDate(programId, date);
  const exercisesList = await getExercises();
  // Only ever trust an internal /coach/... path here, never an open redirect target.
  const backHref = back && back.startsWith("/coach/") ? back : `/coach/programs/${programId}`;
  const blocks = workout?.blocks ?? [];

  return (
    <div className="space-y-5">
      <div>
        <Link href={backHref} className="text-sm text-sky-600 hover:text-sky-700">
          ← {program.name}
        </Link>
        <h1 className="text-xl font-semibold text-slate-900 mt-1">{formatDate(date)}</h1>
      </div>

      <Card>
        <CardHeader title="Workout Label" subtitle="Optional — e.g. &quot;Lower A&quot; or &quot;Game Day&quot;" />
        <div className="p-5 flex items-end gap-3">
          <form action={updateWorkoutTitleAction.bind(null, programId, date)} className="flex-1 flex items-end gap-3">
            <div className="flex-1">
              <input name="title" defaultValue={workout?.title ?? ""} className={inputClass} placeholder="Workout title" />
            </div>
            <button type="submit" className={buttonSecondary}>
              Save
            </button>
          </form>
          {workout && (
            <form action={deleteWorkoutAction.bind(null, workout.id, programId)}>
              <button className="text-xs text-slate-400 hover:text-red-600 whitespace-nowrap">Clear this day</button>
            </form>
          )}
        </div>
      </Card>

      {blocks.length === 0 ? (
        <Card><EmptyState message="No exercises yet. Add one below — give it a block name if you want to pair it into a superset." /></Card>
      ) : (
        blocks.map((block, index) => {
          const letter = blockLetter(index);
          const isSuperset = block.exercises.length > 1;
          return (
            <Card key={block.id}>
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-600">
                    {letter}
                  </span>
                  <form action={renameWorkoutBlockAction.bind(null, block.id, programId)} className="flex items-center gap-2">
                    <input
                      name="name"
                      defaultValue={block.name ?? ""}
                      placeholder={isSuperset ? "Superset name (optional)" : "Block name (optional)"}
                      className="text-sm font-medium text-slate-900 border border-transparent hover:border-slate-200 focus:border-sky-400 rounded-md px-2 py-1 focus:outline-none"
                    />
                    <button type="submit" className="text-xs text-slate-400 hover:text-slate-700">
                      Save
                    </button>
                  </form>
                  {isSuperset && (
                    <span className="text-xs font-medium text-sky-700 bg-sky-50 rounded-full px-2 py-0.5">Superset</span>
                  )}
                </div>
                <form action={deleteWorkoutBlockAction.bind(null, block.id, programId)}>
                  <button className="text-xs text-slate-400 hover:text-red-600">Delete Block</button>
                </form>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                      <th className="px-5 py-2 font-medium w-12">{isSuperset ? "#" : ""}</th>
                      <th className="px-3 py-2 font-medium">Exercise</th>
                      <th className="px-3 py-2 font-medium">Sets</th>
                      <th className="px-3 py-2 font-medium">Reps</th>
                      <th className="px-3 py-2 font-medium">Load</th>
                      <th className="px-3 py-2 font-medium">RPE</th>
                      <th className="px-3 py-2 font-medium">Rest</th>
                      <th className="px-3 py-2 font-medium">Notes</th>
                      <th className="px-3 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {block.exercises.map((ex, exIndex) => (
                      <tr key={ex.id} className="border-b border-slate-50 last:border-0">
                        <td className="px-5 py-2 text-slate-500 font-medium">{isSuperset ? `${letter}${exIndex + 1}` : ""}</td>
                        <td className="px-3 py-2 font-medium text-slate-800">{ex.exerciseName}</td>
                        <td className="px-3 py-2 text-slate-700">{ex.sets}</td>
                        <td className="px-3 py-2 text-slate-700">{ex.reps}</td>
                        <td className="px-3 py-2 text-slate-700">{ex.load}</td>
                        <td className="px-3 py-2 text-slate-700">{ex.targetRpe}</td>
                        <td className="px-3 py-2 text-slate-700">{ex.restSec ? `${ex.restSec}s` : "—"}</td>
                        <td className="px-3 py-2 text-slate-500">{ex.notes}</td>
                        <td className="px-3 py-2">
                          <form action={deleteWorkoutExerciseAction.bind(null, ex.id, programId)}>
                            <button className="text-xs text-slate-400 hover:text-red-600">Delete</button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <form
                action={addWorkoutExerciseAction.bind(null, block.id, programId)}
                className="p-5 grid sm:grid-cols-8 gap-2 items-end border-t border-slate-100"
              >
                <div className="sm:col-span-2">
                  <label className={labelClass}>Exercise</label>
                  <select name="exerciseId" required className={inputClass}>
                    {exercisesList.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Sets</label>
                  <input name="sets" type="number" min={1} defaultValue={3} required className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Reps</label>
                  <input name="reps" defaultValue="8" required className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Load</label>
                  <input name="load" className={inputClass} placeholder="75% 1RM" />
                </div>
                <div>
                  <label className={labelClass}>RPE</label>
                  <input name="targetRpe" className={inputClass} placeholder="7" />
                </div>
                <div>
                  <label className={labelClass}>Rest (sec)</label>
                  <input name="restSec" type="number" className={inputClass} />
                </div>
                <div className="sm:col-span-8">
                  <label className={labelClass}>Notes</label>
                  <input name="notes" className={inputClass} />
                </div>
                <button type="submit" className={buttonSecondary}>
                  {block.exercises.length === 0 ? "+ Add Exercise" : `+ Pair Another Exercise Into ${letter} (superset)`}
                </button>
              </form>
            </Card>
          );
        })
      )}

      <Card>
        <CardHeader
          title={blocks.length === 0 ? "Add Exercise" : "Add a New Block"}
          subtitle={
            blocks.length === 0
              ? "Give it a name below only if you want to pair more exercises into it as a superset."
              : "Starts a fresh block after the ones above — name it (e.g. a superset or a section like \"Finisher\") or leave it blank for a plain exercise."
          }
        />
        <form
          action={addWorkoutBlockAction.bind(null, programId, date)}
          className="p-5 grid sm:grid-cols-8 gap-2 items-end"
        >
          <div className="sm:col-span-2">
            <label className={labelClass}>Block Name (optional)</label>
            <input name="blockName" className={inputClass} placeholder="e.g. Superset A, Warm-up, Finisher" />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Exercise</label>
            <select name="exerciseId" required className={inputClass}>
              {exercisesList.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Sets</label>
            <input name="sets" type="number" min={1} defaultValue={3} required className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Reps</label>
            <input name="reps" defaultValue="8" required className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Load</label>
            <input name="load" className={inputClass} placeholder="75% 1RM" />
          </div>
          <div>
            <label className={labelClass}>RPE</label>
            <input name="targetRpe" className={inputClass} placeholder="7" />
          </div>
          <div className="sm:col-span-4">
            <label className={labelClass}>Rest (sec)</label>
            <input name="restSec" type="number" className={inputClass} />
          </div>
          <div className="sm:col-span-4">
            <label className={labelClass}>Notes</label>
            <input name="notes" className={inputClass} />
          </div>
          <button type="submit" className={buttonPrimary}>
            {blocks.length === 0 ? "+ Add Exercise" : "+ Add Block"}
          </button>
        </form>
      </Card>
    </div>
  );
}
