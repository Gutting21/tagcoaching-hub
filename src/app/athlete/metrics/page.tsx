import { getCurrentClient } from "@/lib/currentClient";
import { getBodyMetrics } from "@/lib/queries";
import { addBodyMetricAction } from "@/app/actions";
import { formatDate } from "@/lib/calc";
import { Card, CardHeader, EmptyState, inputClass, labelClass, buttonPrimary } from "@/components/ui";

export default async function AthleteMetricsPage() {
  const { client } = await getCurrentClient();
  const metrics = await getBodyMetrics(client.id);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Check-in</h1>
        <p className="text-sm text-slate-500 mt-1">Log your weight and measurements to track progress over time.</p>
      </div>

      <Card>
        <CardHeader title="Log a Check-in" />
        <form action={addBodyMetricAction.bind(null, client.id)} className="p-5 grid sm:grid-cols-4 gap-3 items-end">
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
}
