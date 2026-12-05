import { getCurrentClient } from "@/lib/currentClient";
import { getHabitLogs, habitWeeklyPct, DEFAULT_HABITS } from "@/lib/queries";
import { setHabitLogAction } from "@/app/actions";
import { formatDate } from "@/lib/calc";
import { Card, CardHeader, Badge } from "@/components/ui";

export default async function AthleteHabitsPage() {
  const { client } = await getCurrentClient();
  const habitLog = await getHabitLogs(client.id);
  const today = new Date().toISOString().slice(0, 10);
  const todayHabits = new Map(habitLog.filter((h) => String(h.date) === today).map((h) => [h.habitName, h.completed]));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Habit Tracker</h1>
        <p className="text-sm text-slate-500 mt-1">Small daily habits, tracked over time.</p>
      </div>

      <Card className="p-5">
        <p className="text-xs font-medium text-slate-500">Overall Consistency</p>
        <p className="text-2xl font-semibold text-slate-900 mt-1">{Math.round(habitWeeklyPct(habitLog) * 100)}%</p>
      </Card>

      <Card>
        <CardHeader title="Today" subtitle={formatDate(today)} />
        <div className="p-5 grid sm:grid-cols-2 gap-3">
          {DEFAULT_HABITS.map((h) => {
            const done = todayHabits.get(h) ?? false;
            return (
              <form
                key={h}
                action={setHabitLogAction.bind(null, client.id, h, today, !done)}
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
        <CardHeader title="History" />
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
              {habitLog.slice(0, 30).map((h) => (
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
}
