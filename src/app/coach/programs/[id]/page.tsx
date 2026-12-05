import { notFound } from "next/navigation";
import { requireSession } from "@/lib/session";
import { getProgramWithDays, getExercises } from "@/lib/queries";
import { addProgramDayAction, addProgramExerciseAction, deleteProgramExerciseAction } from "@/app/actions";
import { Card, CardHeader, EmptyState, inputClass, labelClass, buttonPrimary, buttonSecondary } from "@/components/ui";

export default async function ProgramDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const programId = Number(id);
  await requireSession("COACH");
  const data = await getProgramWithDays(programId);
  if (!data) notFound();
  const exercisesList = await getExercises();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">{data.program.name}</h1>
        <p className="text-sm text-slate-500 mt-1">{data.program.description}</p>
      </div>

      <Card>
        <CardHeader title="Add a Day" />
        <form action={addProgramDayAction.bind(null, programId)} className="p-5 grid sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className={labelClass}>Week</label>
            <input name="week" type="number" min={1} defaultValue={1} required className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Day #</label>
            <input name="day" type="number" min={1} defaultValue={1} required className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Day Label</label>
            <input name="dayLabel" className={inputClass} placeholder="Lower A" />
          </div>
          <button type="submit" className={buttonPrimary}>Add Day</button>
        </form>
      </Card>

      {data.days.length === 0 ? (
        <Card><EmptyState message="No days yet. Add Week 1 / Day 1 above to start building." /></Card>
      ) : (
        data.days.map((day) => (
          <Card key={day.id}>
            <CardHeader title={`Week ${day.week}, Day ${day.day} — ${day.dayLabel || "Untitled"}`} />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                    <th className="px-5 py-2 font-medium">#</th>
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
                  {day.exercises.map((ex) => (
                    <tr key={ex.id} className="border-b border-slate-50 last:border-0">
                      <td className="px-5 py-2 text-slate-500">{ex.order}</td>
                      <td className="px-3 py-2 font-medium text-slate-800">{ex.exerciseName}</td>
                      <td className="px-3 py-2 text-slate-700">{ex.sets}</td>
                      <td className="px-3 py-2 text-slate-700">{ex.reps}</td>
                      <td className="px-3 py-2 text-slate-700">{ex.load}</td>
                      <td className="px-3 py-2 text-slate-700">{ex.targetRpe}</td>
                      <td className="px-3 py-2 text-slate-700">{ex.restSec ? `${ex.restSec}s` : "—"}</td>
                      <td className="px-3 py-2 text-slate-500">{ex.notes}</td>
                      <td className="px-3 py-2">
                        <form action={deleteProgramExerciseAction.bind(null, ex.id, programId)}>
                          <button className="text-xs text-slate-400 hover:text-red-600">Delete</button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <form
              action={addProgramExerciseAction.bind(null, day.id, programId)}
              className="p-5 grid sm:grid-cols-8 gap-2 items-end border-t border-slate-100"
            >
              <div className="sm:col-span-2">
                <label className={labelClass}>Exercise</label>
                <select name="exerciseId" required className={inputClass}>
                  {exercisesList.map((e) => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Order</label>
                <input name="order" type="number" min={1} defaultValue={day.exercises.length + 1} className={inputClass} />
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
              <button type="submit" className={buttonSecondary}>+ Add Exercise to This Day</button>
            </form>
          </Card>
        ))
      )}
    </div>
  );
}
