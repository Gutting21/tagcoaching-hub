import { getCurrentClient } from "@/lib/currentClient";
import { getTodayWorkoutsForClient, getExercises, getTrainingLogs } from "@/lib/queries";
import { addTrainingLogAction, deleteTrainingLogAction } from "@/app/actions";
import { todayIso } from "@/lib/calendar";
import { estimate1RM, formatTrackedResult, formatDate } from "@/lib/calc";
import { Card, CardHeader, EmptyState, inputClass, labelClass, buttonPrimary, buttonSecondary } from "@/components/ui";
import { LogSetForm } from "@/components/LogSetForm";

export default async function AthleteTrainingPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { client } = await getCurrentClient();
  const { date: dateParam } = await searchParams;
  const today = todayIso();
  const date = dateParam || today;
  const workoutsForDate = await getTodayWorkoutsForClient(client.id, date);
  const exercisesList = await getExercises();
  const logs = await getTrainingLogs(client.id);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Training Log</h1>
        <p className="text-sm text-slate-500 mt-1">Log your sets as you go — your coach sees this instantly.</p>
      </div>

      <form method="get" className="flex items-end gap-3">
        <div>
          <label className={labelClass}>View Date</label>
          <input name="date" type="date" defaultValue={date} className={inputClass} />
        </div>
        <button type="submit" className={buttonSecondary}>
          Go
        </button>
      </form>

      {workoutsForDate.length === 0 ? (
        <Card>
          <EmptyState message={`Nothing scheduled for ${formatDate(date)}.`} />
        </Card>
      ) : (
        workoutsForDate.map((w) => (
          <Card key={w.id}>
            <CardHeader title={`${w.programName}${w.title ? ` — ${w.title}` : ""}`} subtitle={formatDate(date)} />
            <div className="divide-y divide-slate-100">
              {w.blocks.map((block, blockIndex) => {
                const letter = String.fromCharCode(65 + blockIndex);
                const isSuperset = block.exercises.length > 1;
                return (
                  <div key={block.id}>
                    {(block.name || isSuperset) && (
                      <p className="px-5 pt-4 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        {block.name || `Superset ${letter}`}
                      </p>
                    )}
                    {block.exercises.map((ex, exIndex) => (
                      <div key={ex.id} className="p-5">
                        <p className="text-sm font-medium text-slate-900">
                          {isSuperset && <span className="text-slate-400 mr-1">{letter}{exIndex + 1}</span>}
                          {ex.exerciseName}
                        </p>
                        <p className="text-xs text-slate-500 mb-3">
                          {ex.sets} x {ex.reps} {ex.load && ex.load !== "-" ? `@ ${ex.load}` : ""}{" "}
                          {ex.targetRpe && ex.targetRpe !== "-" ? `· RPE ${ex.targetRpe}` : ""}
                          {ex.restSec ? ` · rest ${ex.restSec}s` : ""}
                        </p>
                        <form action={addTrainingLogAction.bind(null, client.id)} className="grid sm:grid-cols-6 gap-2 items-end">
                          <input type="hidden" name="exerciseId" value={ex.exerciseId} />
                          <input type="hidden" name="date" value={date} />
                          <div>
                            <label className={labelClass}>Set #</label>
                            <input name="setNumber" type="number" min={1} defaultValue={1} required className={inputClass} />
                          </div>
                          {ex.measurementType === "WEIGHT_REPS" && (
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
                          {ex.measurementType === "REPS_ONLY" && (
                            <div>
                              <label className={labelClass}>Reps</label>
                              <input name="reps" type="number" className={inputClass} />
                            </div>
                          )}
                          {ex.measurementType === "TIME" && (
                            <div>
                              <label className={labelClass}>Duration (sec)</label>
                              <input name="durationSec" type="number" min={0} className={inputClass} />
                            </div>
                          )}
                          {ex.measurementType === "DISTANCE" && (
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
                            <button type="submit" className={buttonSecondary + " w-full"}>
                              Log Set
                            </button>
                          </div>
                        </form>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </Card>
        ))
      )}

      <Card>
        <CardHeader title="Log Any Set" subtitle="Use this for extra work outside your plan" />
        <div className="p-5">
          <LogSetForm clientId={client.id} exercisesList={exercisesList} defaultDate={today} />
        </div>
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
                  <th className="px-3 py-2 font-medium">Time / Distance</th>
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
                    <td className="px-3 py-2 text-slate-700">{formatTrackedResult(log)}</td>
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
