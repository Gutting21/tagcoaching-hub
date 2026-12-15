import { getCurrentClient } from "@/lib/currentClient";
import { getPersonalRecords, getTrainingLogs } from "@/lib/queries";
import { estimate1RM, formatDate, formatTrackedResult, MAIN_LIFTS } from "@/lib/calc";
import { Card, CardHeader, EmptyState, Badge } from "@/components/ui";

export default async function AthleteHistoryPage() {
  const { client } = await getCurrentClient();
  const prs = await getPersonalRecords(client.id);
  const logs = await getTrainingLogs(client.id);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">My Personal Records</h1>
        <p className="text-sm text-slate-500 mt-1">Your best lift on file, pulled straight from your training log.</p>
      </div>

      <Card>
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-slate-100">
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

      <Card>
        <CardHeader title="Full Training History" subtitle={`${logs.length} sets logged`} />
        {logs.length === 0 ? (
          <EmptyState message="Nothing logged yet." />
        ) : (
          <div className="overflow-x-auto max-h-[32rem] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                  <th className="px-5 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">Exercise</th>
                  <th className="px-3 py-2 font-medium">Set</th>
                  <th className="px-3 py-2 font-medium">Weight</th>
                  <th className="px-3 py-2 font-medium">Reps</th>
                  <th className="px-3 py-2 font-medium">Time / Distance</th>
                  <th className="px-3 py-2 font-medium">Est. 1RM</th>
                  <th className="px-3 py-2 font-medium">PR</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const est = estimate1RM(log.weight, log.reps);
                  const isPR =
                    est != null &&
                    prs[log.exerciseName as (typeof MAIN_LIFTS)[number]]?.est1RM === est &&
                    prs[log.exerciseName as (typeof MAIN_LIFTS)[number]]?.date === String(log.date);
                  return (
                    <tr key={log.id} className="border-b border-slate-50 last:border-0">
                      <td className="px-5 py-2 text-slate-700">{formatDate(log.date)}</td>
                      <td className="px-3 py-2 text-slate-700">{log.exerciseName}</td>
                      <td className="px-3 py-2 text-slate-500">{log.setNumber}</td>
                      <td className="px-3 py-2 text-slate-700">{log.weight ?? "—"}</td>
                      <td className="px-3 py-2 text-slate-700">{log.reps ?? "—"}</td>
                      <td className="px-3 py-2 text-slate-700">{formatTrackedResult(log)}</td>
                      <td className="px-3 py-2 text-slate-700">{est ?? "—"}</td>
                      <td className="px-3 py-2">{isPR && <Badge color="amber">PR</Badge>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
