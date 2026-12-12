import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/session";
import {
  getClientDetail,
  getExercises,
  getPrograms,
  getAssignmentsForClient,
  getTrainingLogs,
  getPersonalRecords,
  getNutritionLogs,
  dailyTotals,
  getHabitLogs,
  habitWeeklyPct,
  DEFAULT_HABITS,
  getBodyMetrics,
  getGroupsForClient,
} from "@/lib/queries";
import { estimate1RM, formatDate, MAIN_LIFTS } from "@/lib/calc";
import {
  assignProgramAction,
  createPersonalProgramAction,
  updateClientAction,
  resetClientPasswordAction,
  updateAssignmentStatusAction,
  addTrainingLogAction,
  deleteTrainingLogAction,
  addNutritionLogAction,
  deleteNutritionLogAction,
  setHabitLogAction,
  addBodyMetricAction,
} from "@/app/actions";
import { Card, CardHeader, Badge, statusColor, EmptyState, inputClass, labelClass, buttonPrimary, buttonSecondary } from "@/components/ui";
import { Tabs } from "@/components/Tabs";

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const clientId = Number(id);
  await requireSession("COACH");
  const client = await getClientDetail(clientId);
  if (!client) notFound();

  const [exercisesList, programsList, assignmentsList, trainingLog, prs, nutritionLog, habitLog, metrics, groupsForClient] = await Promise.all([
    getExercises(),
    getPrograms(),
    getAssignmentsForClient(clientId),
    getTrainingLogs(clientId),
    getPersonalRecords(clientId),
    getNutritionLogs(clientId),
    getHabitLogs(clientId),
    getBodyMetrics(clientId),
    getGroupsForClient(clientId),
  ]);

  const activeAssignment = assignmentsList.find((a) => a.status === "ACTIVE");
  const totals = dailyTotals(nutritionLog);
  const today = new Date().toISOString().slice(0, 10);
  const todayHabits = new Map(habitLog.filter((h) => String(h.date) === today).map((h) => [h.habitName, h.completed]));

  const overviewTab = (
    <div className="grid lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 space-y-5">
        <Card>
          <CardHeader title="Profile" />
          <form action={updateClientAction.bind(null, clientId)} className="p-5 grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className={labelClass}>Goal</label>
              <input name="goal" defaultValue={client.goal ?? ""} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select name="status" defaultValue={client.status} className={inputClass}>
                <option value="ACTIVE">Active</option>
                <option value="ON_HOLD">On Hold</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Date of Birth</label>
              <input name="dob" type="date" defaultValue={client.dob ?? ""} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Start Date</label>
              <input name="startDate" type="date" defaultValue={client.startDate ?? ""} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Email</label>
              <input value={client.email} disabled className={`${inputClass} bg-slate-50 text-slate-400`} />
            </div>
            <div>
              <label className={labelClass}>Emergency Contact</label>
              <input name="emergencyContactName" defaultValue={client.emergencyContactName ?? ""} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Emergency Phone</label>
              <input name="emergencyContactPhone" defaultValue={client.emergencyContactPhone ?? ""} className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Medical / Injury Notes</label>
              <textarea name="medicalNotes" defaultValue={client.medicalNotes ?? ""} rows={2} className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Coach Notes</label>
              <textarea name="coachNotes" defaultValue={client.coachNotes ?? ""} rows={2} className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className={buttonPrimary}>Save Profile</button>
            </div>
          </form>
        </Card>

        <Card>
          <CardHeader title="Account" subtitle="Set a new login password for this client" />
          <form action={resetClientPasswordAction.bind(null, clientId)} className="p-5 flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <label className={labelClass}>New Password</label>
              <input
                name="newPassword"
                type="text"
                required
                minLength={6}
                className={inputClass}
                placeholder="At least 6 characters"
              />
              <p className="text-xs text-slate-400 mt-1">
                Share this with {client.name.split(" ")[0]} directly, or point them to "Forgot password?" on the login page instead.
              </p>
            </div>
            <button type="submit" className={buttonPrimary}>Set Password</button>
          </form>
        </Card>

        <Card>
          <CardHeader title="Program History" />
          {assignmentsList.length === 0 ? (
            <EmptyState message="No program assigned yet." />
          ) : (
            <div className="divide-y divide-slate-100">
              {assignmentsList.map((a) => (
                <div key={a.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{a.programName}</p>
                    <p className="text-xs text-slate-500">
                      {formatDate(a.startDate)} - {a.endDate ? formatDate(a.endDate) : "present"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge color={statusColor(a.status)}>{a.status}</Badge>
                    {a.status === "ACTIVE" && (
                      <form action={updateAssignmentStatusAction.bind(null, a.id, clientId, "PAUSED")}>
                        <button className="text-xs text-slate-500 hover:text-slate-800 underline">Pause</button>
                      </form>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="space-y-5">
        <Card className="p-5 space-y-2">
          <p className="text-xs font-medium text-slate-500">Current Program</p>
          <p className="text-sm font-semibold text-slate-900">{activeAssignment?.programName ?? "None assigned"}</p>
          {activeAssignment && <p className="text-xs text-slate-400">since {formatDate(activeAssignment.startDate)}</p>}
          <Link href={`/coach/clients/${clientId}/calendar`} className={buttonPrimary + " w-full justify-center"}>
            Open Calendar →
          </Link>
        </Card>
        <Card>
          <CardHeader title="Start a New Program" subtitle={`Build a calendar from scratch just for ${client.name.split(" ")[0]}`} />
          <form action={createPersonalProgramAction.bind(null, clientId)} className="p-5 space-y-3">
            <div>
              <label className={labelClass}>Program Name</label>
              <input name="name" defaultValue={`${client.name}'s Program`} required className={inputClass} />
            </div>
            <button type="submit" className={buttonSecondary + " w-full"}>Create &amp; Open Calendar</button>
          </form>
        </Card>
        <Card>
          <CardHeader title="Assign an Existing Program" subtitle="Starts today" />
          <form action={assignProgramAction} className="p-5 space-y-3">
            <input type="hidden" name="clientId" value={clientId} />
            <div>
              <label className={labelClass}>Program</label>
              <select name="programId" required className={inputClass}>
                {programsList.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className={buttonPrimary + " w-full"}>Assign</button>
          </form>
        </Card>
        <Card className="p-5 space-y-2">
          <p className="text-xs font-medium text-slate-500">Groups</p>
          {groupsForClient.length === 0 ? (
            <p className="text-sm text-slate-400">Not in any group.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {groupsForClient.map((g) => (
                <Link key={g.id} href={`/coach/groups/${g.id}`}>
                  <Badge color="sky">{g.name}</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );

  const prTab = (
    <Card>
      <CardHeader title="Personal Records" subtitle="Best lift on file per main lift" />
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 divide-x divide-slate-100">
        {MAIN_LIFTS.map((lift) => {
          const pr = prs[lift];
          return (
            <div key={lift} className="p-5">
              <p className="text-xs font-medium text-slate-500">{lift}</p>
              {pr ? (
                <>
                  <p className="text-2xl font-semibold text-slate-900 mt-1">{pr.weight} lb</p>
                  <p className="text-xs text-slate-400 mt-1">{pr.reps} reps · est. 1RM {pr.est1RM} lb</p>
                  <p className="text-xs text-slate-400">{formatDate(pr.date)}</p>
                </>
              ) : (
                <p className="text-sm text-slate-400 mt-2">No data yet</p>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );

  const trainingTab = (
    <div className="space-y-5">
      <Card>
        <CardHeader title="Log a Set" />
        <form action={addTrainingLogAction.bind(null, clientId)} className="p-5 grid sm:grid-cols-6 gap-3 items-end">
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
            <label className={labelClass}>Weight (lb)</label>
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
            <label className={labelClass}>Notes</label>
            <input name="notes" className={inputClass} />
          </div>
          <button type="submit" className={buttonPrimary}>Add Set</button>
        </form>
      </Card>
      <Card>
        <CardHeader title="Recent Sets" subtitle={`${trainingLog.length} sets logged all-time`} />
        {trainingLog.length === 0 ? (
          <EmptyState message="No training logged yet." />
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
                  <th className="px-3 py-2 font-medium">RPE</th>
                  <th className="px-3 py-2 font-medium">Est. 1RM</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {trainingLog.slice(0, 25).map((log) => (
                  <tr key={log.id} className="border-b border-slate-50 last:border-0">
                    <td className="px-5 py-2 text-slate-700">{formatDate(log.date)}</td>
                    <td className="px-3 py-2 text-slate-700">{log.exerciseName}</td>
                    <td className="px-3 py-2 text-slate-500">{log.setNumber}</td>
                    <td className="px-3 py-2 text-slate-700">{log.weight ?? "—"}</td>
                    <td className="px-3 py-2 text-slate-700">{log.reps ?? "—"}</td>
                    <td className="px-3 py-2 text-slate-500">{log.rpe ?? "—"}</td>
                    <td className="px-3 py-2 text-slate-700">{estimate1RM(log.weight, log.reps) ?? "—"}</td>
                    <td className="px-3 py-2">
                      <form action={deleteTrainingLogAction.bind(null, log.id, clientId)}>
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

  const nutritionTab = (
    <div className="space-y-5">
      <Card>
        <CardHeader title="Log a Meal" />
        <form action={addNutritionLogAction.bind(null, clientId)} className="p-5 grid sm:grid-cols-6 gap-3 items-end">
          <div>
            <label className={labelClass}>Date</label>
            <input name="date" type="date" required defaultValue={today} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Meal</label>
            <select name="meal" required className={inputClass}>
              <option>Breakfast</option>
              <option>Lunch</option>
              <option>Dinner</option>
              <option>Snack</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Description</label>
            <input name="description" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Calories</label>
            <input name="calories" type="number" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Protein (g)</label>
            <input name="protein" type="number" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Carbs (g)</label>
            <input name="carbs" type="number" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Fat (g)</label>
            <input name="fat" type="number" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Water (oz)</label>
            <input name="water" type="number" className={inputClass} />
          </div>
          <button type="submit" className={buttonPrimary}>Add Meal</button>
        </form>
      </Card>
      <Card>
        <CardHeader title="Daily Totals" />
        {totals.length === 0 ? (
          <EmptyState message="No nutrition logged yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                  <th className="px-5 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">Calories</th>
                  <th className="px-3 py-2 font-medium">Protein</th>
                  <th className="px-3 py-2 font-medium">Carbs</th>
                  <th className="px-3 py-2 font-medium">Fat</th>
                </tr>
              </thead>
              <tbody>
                {totals.map((t) => (
                  <tr key={t.date} className="border-b border-slate-50 last:border-0">
                    <td className="px-5 py-2 text-slate-700">{formatDate(t.date)}</td>
                    <td className="px-3 py-2 text-slate-700">{t.calories}</td>
                    <td className="px-3 py-2 text-slate-700">{t.protein}g</td>
                    <td className="px-3 py-2 text-slate-700">{t.carbs}g</td>
                    <td className="px-3 py-2 text-slate-700">{t.fat}g</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <Card>
        <CardHeader title="Recent Entries" />
        <div className="divide-y divide-slate-100">
          {nutritionLog.slice(0, 10).map((n) => (
            <div key={n.id} className="flex items-center justify-between px-5 py-2.5 text-sm">
              <div>
                <span className="font-medium text-slate-800">{n.meal}</span>{" "}
                <span className="text-slate-500">· {n.description}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400">{n.calories} cal</span>
                <form action={deleteNutritionLogAction.bind(null, n.id, clientId)}>
                  <button className="text-xs text-slate-400 hover:text-red-600">Delete</button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );

  const habitsTab = (
    <div className="space-y-5">
      <Card className="p-5">
        <p className="text-xs font-medium text-slate-500">Overall Habit Consistency</p>
        <p className="text-2xl font-semibold text-slate-900 mt-1">{Math.round(habitWeeklyPct(habitLog) * 100)}%</p>
      </Card>
      <Card>
        <CardHeader title="Today's Habits" subtitle={formatDate(today)} />
        <div className="p-5 grid sm:grid-cols-2 gap-3">
          {DEFAULT_HABITS.map((h) => {
            const done = todayHabits.get(h) ?? false;
            return (
              <form
                key={h}
                action={setHabitLogAction.bind(null, clientId, h, today, !done)}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
              >
                <span className="text-sm text-slate-700">{h}</span>
                <button
                  type="submit"
                  className={`h-6 w-6 rounded-md border flex items-center justify-center text-xs ${
                    done ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-300 text-transparent"
                  }`}
                >
                  ✓
                </button>
              </form>
            );
          })}
        </div>
      </Card>
      <Card>
        <CardHeader title="Recent Habit Log" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                <th className="px-5 py-2 font-medium">Date</th>
                <th className="px-3 py-2 font-medium">Habit</th>
                <th className="px-3 py-2 font-medium">Completed</th>
              </tr>
            </thead>
            <tbody>
              {habitLog.slice(0, 20).map((h) => (
                <tr key={h.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-5 py-2 text-slate-700">{formatDate(h.date)}</td>
                  <td className="px-3 py-2 text-slate-700">{h.habitName}</td>
                  <td className="px-3 py-2">{h.completed ? <Badge color="green">Yes</Badge> : <Badge>No</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );

  const metricsTab = (
    <div className="space-y-5">
      <Card>
        <CardHeader title="Log a Check-in" />
        <form action={addBodyMetricAction.bind(null, clientId)} className="p-5 grid sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className={labelClass}>Date</label>
            <input name="date" type="date" required defaultValue={today} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Weight (lb)</label>
            <input name="weight" type="number" step="0.1" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Body Fat %</label>
            <input name="bodyFatPct" type="number" step="0.1" className={inputClass} placeholder="e.g. 22.5" />
          </div>
          <div>
            <label className={labelClass}>Waist (in)</label>
            <input name="waist" type="number" step="0.1" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Chest (in)</label>
            <input name="chest" type="number" step="0.1" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Arms (in)</label>
            <input name="arms" type="number" step="0.1" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Hips (in)</label>
            <input name="hips" type="number" step="0.1" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Thighs (in)</label>
            <input name="thighs" type="number" step="0.1" className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Notes</label>
            <input name="notes" className={inputClass} />
          </div>
          <button type="submit" className={buttonPrimary}>Add Check-in</button>
        </form>
      </Card>
      <Card>
        <CardHeader title="Check-in History" />
        {metrics.length === 0 ? (
          <EmptyState message="No check-ins logged yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                  <th className="px-5 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">Weight</th>
                  <th className="px-3 py-2 font-medium">Body Fat %</th>
                  <th className="px-3 py-2 font-medium">Waist</th>
                  <th className="px-3 py-2 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody>
                {metrics.map((m) => (
                  <tr key={m.id} className="border-b border-slate-50 last:border-0">
                    <td className="px-5 py-2 text-slate-700">{formatDate(m.date)}</td>
                    <td className="px-3 py-2 text-slate-700">{m.weight ?? "—"} lb</td>
                    <td className="px-3 py-2 text-slate-700">{m.bodyFatPct != null ? `${Math.round(m.bodyFatPct * 1000) / 10}%` : "—"}</td>
                    <td className="px-3 py-2 text-slate-700">{m.waist ?? "—"} in</td>
                    <td className="px-3 py-2 text-slate-500">{m.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{client.name}</h1>
          <p className="text-sm text-slate-500">{client.email}</p>
        </div>
        <Badge color={statusColor(client.status)}>{client.status}</Badge>
      </div>
      <Tabs
        tabs={[
          { id: "overview", label: "Overview", content: overviewTab },
          { id: "prs", label: "Personal Records", content: prTab },
          { id: "training", label: "Training Log", content: trainingTab },
          { id: "nutrition", label: "Nutrition", content: nutritionTab },
          { id: "habits", label: "Habits", content: habitsTab },
          { id: "metrics", label: "Body Metrics", content: metricsTab },
        ]}
      />
    </div>
  );
}
