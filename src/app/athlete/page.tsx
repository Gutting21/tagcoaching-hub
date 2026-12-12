import { getCurrentClient } from "@/lib/currentClient";
import { getTodayWorkoutsForClient, getPersonalRecords, getHabitLogs, DEFAULT_HABITS } from "@/lib/queries";
import { setHabitLogAction } from "@/app/actions";
import { todayIso } from "@/lib/calendar";
import { Card, CardHeader, EmptyState } from "@/components/ui";
import { MAIN_LIFTS, formatDate } from "@/lib/calc";
import Link from "next/link";

export default async function AthleteDashboard() {
  const { session, client } = await getCurrentClient();
  const today = todayIso();
  const todaysWorkouts = await getTodayWorkoutsForClient(client.id, today);
  const prs = await getPersonalRecords(client.id);
  const habitLog = await getHabitLogs(client.id);
  const todayHabits = new Map(habitLog.filter((h) => String(h.date) === today).map((h) => [h.habitName, h.completed]));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Hi {session.name.split(" ")[0]} 👋</h1>
        <p className="text-sm text-slate-500 mt-1">Here&apos;s your plan for {formatDate(today)}.</p>
      </div>

      <Card>
        <CardHeader title="Today's Workout" />
        {todaysWorkouts.length === 0 ? (
          <EmptyState message="Nothing scheduled for today — check with your coach if you think that's wrong." />
        ) : (
          <div className="divide-y divide-slate-100">
            {todaysWorkouts.map((w) => (
              <div key={w.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {w.programName}
                    {w.title ? ` — ${w.title}` : ""}
                  </p>
                  <p className="text-xs text-slate-500">
                    {w.blocks.flatMap((b) => b.exercises.map((e) => e.exerciseName)).join(", ")}
                  </p>
                </div>
                <Link href={`/athlete/training?date=${today}`} className="text-sm font-medium text-sky-600 hover:text-sky-700 whitespace-nowrap">
                  Log this →
                </Link>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <CardHeader title="Today's Habits" />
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
        <CardHeader title="Your Personal Records" />
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-slate-100">
          {MAIN_LIFTS.map((lift) => (
            <div key={lift} className="p-4">
              <p className="text-xs font-medium text-slate-500">{lift}</p>
              <p className="text-lg font-semibold text-slate-900 mt-1">{prs[lift] ? `${prs[lift]!.weight} lb` : "—"}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
