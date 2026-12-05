import { requireSession } from "@/lib/session";
import { getExercises } from "@/lib/queries";
import { createExerciseAction } from "@/app/actions";
import { Card, CardHeader, inputClass, labelClass, buttonPrimary, Badge } from "@/components/ui";

export default async function ExercisesPage() {
  await requireSession("COACH");
  const list = await getExercises();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Exercise Library</h1>
        <p className="text-sm text-slate-500 mt-1">Master exercise list used by the Workout Builder and Training Log.</p>
      </div>

      <Card>
        <CardHeader title="Add an Exercise" />
        <form action={createExerciseAction} className="p-5 grid sm:grid-cols-6 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className={labelClass}>Name *</label>
            <input name="name" required className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Category</label>
            <input name="category" className={inputClass} placeholder="Strength" />
          </div>
          <div>
            <label className={labelClass}>Muscle Group</label>
            <input name="muscleGroup" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Equipment</label>
            <input name="equipment" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Measurement</label>
            <select name="measurementType" className={inputClass}>
              <option value="WEIGHT_REPS">Weight x Reps</option>
              <option value="REPS_ONLY">Reps Only</option>
              <option value="TIME">Time</option>
              <option value="DISTANCE">Distance</option>
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className={labelClass}>Video / Demo Link</label>
            <input name="videoLink" className={inputClass} />
          </div>
          <div className="sm:col-span-3">
            <label className={labelClass}>Coaching Cues</label>
            <input name="cues" className={inputClass} />
          </div>
          <button type="submit" className={buttonPrimary}>Add Exercise</button>
        </form>
      </Card>

      <Card>
        <CardHeader title={`All Exercises (${list.length})`} />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                <th className="px-5 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Category</th>
                <th className="px-3 py-2 font-medium">Muscle Group</th>
                <th className="px-3 py-2 font-medium">Equipment</th>
                <th className="px-3 py-2 font-medium">Measurement</th>
              </tr>
            </thead>
            <tbody>
              {list.map((e) => (
                <tr key={e.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-5 py-2 font-medium text-slate-800">{e.name}</td>
                  <td className="px-3 py-2"><Badge>{e.category}</Badge></td>
                  <td className="px-3 py-2 text-slate-600">{e.muscleGroup}</td>
                  <td className="px-3 py-2 text-slate-600">{e.equipment}</td>
                  <td className="px-3 py-2 text-slate-500">{e.measurementType.replace("_", " ").toLowerCase()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
