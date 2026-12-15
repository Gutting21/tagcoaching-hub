import { getCurrentClient } from "@/lib/currentClient";
import { getPersonalRecords, getTrainingLogs } from "@/lib/queries";
import { formatDate, MAIN_LIFTS } from "@/lib/calc";
import { Card, CardHeader, EmptyState } from "@/components/ui";
import { ExerciseHistoryTable } from "@/components/ExerciseHistoryTable";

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
        <CardHeader title="Exercise History" subtitle={`${logs.length} sets logged — look up any exercise to see your history and personal best for it`} />
        {logs.length === 0 ? (
          <EmptyState message="Nothing logged yet." />
        ) : (
          <ExerciseHistoryTable logs={logs} />
        )}
      </Card>
    </div>
  );
}
