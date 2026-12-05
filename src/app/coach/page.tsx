import Link from "next/link";
import { requireSession } from "@/lib/session";
import { getClientsForCoach, leaderboardConsistency, leaderboardHabits } from "@/lib/queries";
import { Card, CardHeader, StatCard, Badge, statusColor, EmptyState } from "@/components/ui";

export default async function CoachDashboard() {
  const session = await requireSession("COACH");
  const clientRows = await getClientsForCoach(session.userId);
  const activeCount = clientRows.filter((c) => c.status === "ACTIVE").length;
  const consistency = await leaderboardConsistency(session.userId);
  const habits = await leaderboardHabits(session.userId);
  const totalSets = consistency.reduce((sum, c) => sum + c.totalSets, 0);
  const avgHabitPct = habits.length ? habits.reduce((s, h) => s + h.pct, 0) / habits.length : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Welcome back, {session.name.split(" ")[0]}</h1>
        <p className="text-sm text-slate-500 mt-1">Here&apos;s how your clients are doing.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Active Clients" value={activeCount} sub={`${clientRows.length} total`} />
        <StatCard label="Sets Logged" value={totalSets} sub="all-time" />
        <StatCard label="Avg Habit Consistency" value={`${Math.round(avgHabitPct * 100)}%`} />
        <StatCard label="Programs Available" value="3" sub="in Workout Builder" />
      </div>

      <Card>
        <CardHeader
          title="Your Clients"
          subtitle="Quick view — search and filter on the Clients tab"
          action={
            <Link href="/coach/clients" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
              View all →
            </Link>
          }
        />
        {clientRows.length === 0 ? (
          <EmptyState message="No clients yet. Add your first client from the Clients tab." />
        ) : (
          <div className="divide-y divide-slate-100">
            {clientRows.slice(0, 6).map((c) => (
              <Link
                key={c.clientId}
                href={`/coach/clients/${c.clientId}`}
                className="flex items-center justify-between px-5 py-3 hover:bg-slate-50 transition"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">{c.name}</p>
                  <p className="text-xs text-slate-500">{c.currentProgram ?? "No active program"}</p>
                </div>
                <Badge color={statusColor(c.status)}>{c.status}</Badge>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
