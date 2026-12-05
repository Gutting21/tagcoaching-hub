import { getCurrentClient } from "@/lib/currentClient";
import { getNutritionLogs, dailyTotals } from "@/lib/queries";
import { addNutritionLogAction, deleteNutritionLogAction } from "@/app/actions";
import { formatDate } from "@/lib/calc";
import { Card, CardHeader, EmptyState, inputClass, labelClass, buttonPrimary } from "@/components/ui";

export default async function AthleteNutritionPage() {
  const { client } = await getCurrentClient();
  const nutritionLog = await getNutritionLogs(client.id);
  const totals = dailyTotals(nutritionLog);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Nutrition Log</h1>
        <p className="text-sm text-slate-500 mt-1">Track your meals and daily totals.</p>
      </div>

      <Card>
        <CardHeader title="Log a Meal" />
        <form action={addNutritionLogAction.bind(null, client.id)} className="p-5 grid sm:grid-cols-6 gap-3 items-end">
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
                <form action={deleteNutritionLogAction.bind(null, n.id, client.id)}>
                  <button className="text-xs text-slate-400 hover:text-red-600">Delete</button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
