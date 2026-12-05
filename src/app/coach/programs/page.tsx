import Link from "next/link";
import { requireSession } from "@/lib/session";
import { getPrograms } from "@/lib/queries";
import { createProgramAction } from "@/app/actions";
import { Card, CardHeader, EmptyState, inputClass, labelClass, buttonPrimary } from "@/components/ui";

export default async function ProgramsPage() {
  await requireSession("COACH");
  const list = await getPrograms();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Workout Builder</h1>
        <p className="text-sm text-slate-500 mt-1">Design programs day-by-day, then assign them to clients.</p>
      </div>

      <Card>
        <CardHeader title="New Program" />
        <form action={createProgramAction} className="p-5 grid sm:grid-cols-4 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className={labelClass}>Program Name *</label>
            <input name="name" required className={inputClass} placeholder="Strength Foundations - Phase 1" />
          </div>
          <div>
            <label className={labelClass}>Level</label>
            <input name="level" className={inputClass} placeholder="Intermediate" />
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <input name="description" className={inputClass} />
          </div>
          <button type="submit" className={buttonPrimary}>Create Program</button>
        </form>
      </Card>

      <Card>
        <CardHeader title="All Programs" />
        {list.length === 0 ? (
          <EmptyState message="No programs yet. Create one above." />
        ) : (
          <div className="divide-y divide-slate-100">
            {list.map((p) => (
              <Link key={p.id} href={`/coach/programs/${p.id}`} className="flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition">
                <div>
                  <p className="text-sm font-medium text-slate-900">{p.name}</p>
                  <p className="text-xs text-slate-500">{p.description}</p>
                </div>
                <span className="text-xs text-slate-400">{p.level}</span>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
