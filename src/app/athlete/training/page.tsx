import { getCurrentClient } from "@/lib/currentClient";
import { getActiveAssignment, getProgramWithDays, getExercises, getTrainingLogs } from "@/lib/queries";
import { addTrainingLogAction, deleteTrainingLogAction } from "@/app/actions";
import { estimate1RM, formatDate } from "@/lib/calc";
import { Card, CardHeader, EmptyState, inputClass, labelClass, buttonPrimary, buttonSecondary } from "@/components/ui";

export default async function AthleteTrainingPage({
  searchParams,
}: {
  searchParams: Promise<{ day?: string }>;
}) {
  const { client } = await getCurrentClient();
  const { day } = await searchParams;
  const activeAssignment = await getActiveAssignment(client.id);
  const program = activeAssignment ? await getProgramWithDays(activeAssignment.programId) : null;
  const selectedDay = day && program ? program.days.find((d) => d.id === Number(day)) : null;
  const exercisesList = await getExercises();
  const logs = await getTrainingLogs(client.id);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Training Log</h1>
        <p className="text-sm text-slate-500 mt-1">Log your sets as you go — your coach sees this instantly.</p>
      </div>

      {selectedDay && (
        <Card>
          <CardHeader title={`Today's Workout: Week ${selectedDay.week}, Day ${selectedDay.day} — ${selectedDay.dayLabel}`} />
          <div className="divide-y divide-slate-100">
            {selectedDay.exercises.map((ex) => (
              <div key={ex.id} className="p-5">
                <p className="text-sm font-medium text-slate-900">{ex.exerciseName}</p>
                <p className="text-xs text-slate-500 mb-3">
                  {ex.sets} x {ex.reps} {ex.load && ex.load !== "-" ? `@ ${ex.load}` : ""} {ex.targetRpe && ex.targetRpe !== "-" ? `· RPE ${ex.targetRpe}` : ""}
                  {ex.restSec ? ` · rest ${ex.restSec}s` : ""}
                </p>
                <form action={addTrainingLogAction.bind(null, client.id)} className="grid sm:grid-cols-6 gap-2 items-end">
                  <input type="hidden" name="exerciseId" value={ex.exerciseId} />
                  <input type="hidden" name="date" value={today} />
                  <div>
                    <label className={labelClass}>Set #</label>
                    <input name="setNumber" type="number" min={1} defaultValue={1} required className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Weight</label>
                    <input name="weight" type="number" step="0.5" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Reps</label>
                    <input name="reps" type="number" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>RPE</label>
                    <input name="rpe" type="number" step="0.5" className={inputClass} />
                  </div>
                  <div className="sm:col-span-2">
                    <button type="submit" className={buttonSecondary + " w-full"}>Log Set</button>
                  </div>
                </form>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title="Log Any Set" subtitle="Use this for extra work outside your plan" />
        <form action={addTrainingLogAction.bind(null, client.id)} className="p-5 grid sm:grid-cols-6 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className={labelClass}>Exercise</label>
            <select name="exerciseId" required className={inputClass}>
              {exercisesList.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Date</label>
            <input name="date" type="date" required defaultValue={today} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Set #</label>
            <input name="setNumber" type="number" min={1} defaultValue={1} required className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Weight</label>
            <input name="weight" type="number" step="0.5" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Reps</label>
            <input name="reps" type="number" className={inputClass} />
          </div>
          <button type="submit" className={buttonPrimary}>Add Set</button>
        </form>
      </Card>

      <Card>
        <CardHeader title="Recent Sets" subtitle={`${logs.length} sets logged all-time`} />
        {logs.length === 0 ? (
          <EmptyState message="Nothing logged yet — add your first set above." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                  <th className="px-5 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">Exercise</th>
                  <th className="px-3 py-2 font-medium">Set</th>
                  <th className="px-3 py-2 font-medium">Weight</th>
                  <th className="px-3 py-2 font-medium">Reps</th>
                  <th className="px-3 py-2 font-medium">Est. 1RM</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {logs.slice(0, 25).map((log) => (
                  <tr key={log.id} className="border-b border-slate-50 last:border-0">
                    <td className="px-5 py-2 text-slate-700">{formatDate(log.date)}</td>
                    <td className="px-3 py-2 text-slate-700">{log.exerciseName}</td>
                    <td className="px-3 py-2 text-slate-500">{log.setNumber}</td>
                    <td className="px-3 py-2 text-slate-700">{log.weight ?? "—"}</td>
                    <td className="px-3 py-2 text-slate-700">{log.reps ?? "—"}</td>
                    <td className="px-3 py-2 text-slate-700">{estimate1RM(log.weight, log.reps) ?? "—"}</td>
                    <td className="px-3 py-2">
                      <form action={deleteTrainingLogAction.bind(null, log.id, client.id)}>
                        <button className="text-xs text-slate-400 hover:text-red-600">Delete</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
