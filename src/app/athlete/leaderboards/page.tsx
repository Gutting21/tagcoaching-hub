import { getCurrentClient } from "@/lib/currentClient";
import {
  getExercises,
  leaderboardTopLift,
  leaderboardConsistency,
  leaderboardHabits,
  leaderboardBodyComp,
} from "@/lib/queries";
import { formatDate } from "@/lib/calc";
import { Card, CardHeader, EmptyState } from "@/components/ui";

function Medal({ rank }: { rank: number }) {
  const medals = ["🥇", "🥈", "🥉"];
  return <span className="w-6 inline-block text-center">{medals[rank] ?? rank + 1}</span>;
}

export default async function AthleteLeaderboardsPage({
  searchParams,
}: {
  searchParams: Promise<{ exercise?: string }>;
}) {
  const { client } = await getCurrentClient();
  const { exercise = "Back Squat" } = await searchParams;
  const exercisesList = await getExercises();

  const [topLift, consistency, habits, bodyComp] = await Promise.all([
    leaderboardTopLift(client.coachId, exercise),
    leaderboardConsistency(client.coachId),
    leaderboardHabits(client.coachId),
    leaderboardBodyComp(client.coachId),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Leaderboards</h1>
        <p className="text-sm text-slate-500 mt-1">See how you stack up against your training group.</p>
      </div>

      <Card>
        <CardHeader
          title="Top Lift Leaderboard"
          action={
            <form method="get" className="flex items-center gap-2">
              <select name="exercise" defaultValue={exercise} className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm">
                {exercisesList.map((e) => (
                  <option key={e.id} value={e.name}>{e.name}</option>
                ))}
              </select>
              <button type="submit" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">Go</button>
            </form>
          }
        />
        {topLift.length === 0 ? (
          <EmptyState message={`No logged sets for ${exercise} yet.`} />
        ) : (
          <div className="divide-y divide-slate-100">
            {topLift.map((row, i) => (
              <div key={row.clientId} className={`flex items-center justify-between px-5 py-3 ${row.clientId === client.id ? "bg-indigo-50/60" : ""}`}>
                <div className="flex items-center gap-3">
                  <Medal rank={i} />
                  <span className="text-sm font-medium text-slate-800">{row.name}{row.clientId === client.id ? " (you)" : ""}</span>
                </div>
                <div className="text-sm text-slate-600">
                  {row.weight} lb x {row.reps} <span className="text-xs text-slate-400 ml-2">{formatDate(row.date)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid lg:grid-cols-3 gap-5">
        <Card>
          <CardHeader title="Consistency" subtitle="Total sets logged" />
          <div className="divide-y divide-slate-100">
            {consistency.map((row, i) => (
              <div key={row.clientId} className={`flex items-center justify-between px-5 py-3 ${row.clientId === client.id ? "bg-indigo-50/60" : ""}`}>
                <div className="flex items-center gap-3">
                  <Medal rank={i} />
                  <span className="text-sm font-medium text-slate-800">{row.name}</span>
                </div>
                <span className="text-sm text-slate-600">{row.totalSets} sets</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Habit Consistency" subtitle="Avg completion %" />
          <div className="divide-y divide-slate-100">
            {habits.map((row, i) => (
              <div key={row.clientId} className={`flex items-center justify-between px-5 py-3 ${row.clientId === client.id ? "bg-indigo-50/60" : ""}`}>
                <div className="flex items-center gap-3">
                  <Medal rank={i} />
                  <span className="text-sm font-medium text-slate-800">{row.name}</span>
                </div>
                <span className="text-sm text-slate-600">{Math.round(row.pct * 100)}%</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Body Composition" subtitle="Weight change since first check-in" />
          <div className="divide-y divide-slate-100">
            {bodyComp.map((row, i) => (
              <div key={row.clientId} className={`flex items-center justify-between px-5 py-3 ${row.clientId === client.id ? "bg-indigo-50/60" : ""}`}>
                <div className="flex items-center gap-3">
                  <Medal rank={i} />
                  <span className="text-sm font-medium text-slate-800">{row.name}</span>
                </div>
                <span className={`text-sm ${row.change != null && row.change < 0 ? "text-emerald-600" : "text-slate-600"}`}>
                  {row.change == null ? "—" : row.change > 0 ? `+${row.change} lb` : `${row.change} lb`}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
