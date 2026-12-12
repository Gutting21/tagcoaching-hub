import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/session";
import { getProgramWithWorkouts } from "@/lib/queries";
import { duplicateProgramAction } from "@/app/actions";
import { Card, CardHeader, inputClass, labelClass, buttonPrimary } from "@/components/ui";
import { ProgramCalendarGrid } from "@/components/ProgramCalendarGrid";
import { todayIso } from "@/lib/calendar";
import { formatDate } from "@/lib/calc";

export default async function ProgramDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ month?: string }>;
}) {
  const { id } = await params;
  const programId = Number(id);
  await requireSession("COACH");
  const data = await getProgramWithWorkouts(programId);
  if (!data) notFound();
  const { month: monthParam } = await searchParams;
  const month = monthParam || todayIso().slice(0, 7);

  const workoutsByDate = new Map(
    data.workouts.map((w) => [
      String(w.date),
      { title: w.title, exerciseCount: w.blocks.reduce((n, b) => n + b.exercises.length, 0) },
    ])
  );

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{data.program.name}</h1>
          <p className="text-sm text-slate-500 mt-1">{data.program.description}</p>
        </div>
        <Link href="/coach/programs" className="text-sm text-sky-600 hover:text-sky-700">
          ← All Programs
        </Link>
      </div>

      <ProgramCalendarGrid
        month={month}
        workoutsByDate={workoutsByDate}
        monthHref={(m) => `/coach/programs/${programId}?month=${m}`}
        dayHref={(iso) => `/coach/programs/${programId}/day?date=${iso}`}
      />

      <Card>
        <CardHeader
          title="Duplicate This Program"
          subtitle="Copy every workout into a new program, shifting all dates by the same amount — handy for re-running the same block for a new season."
        />
        {data.workouts.length === 0 ? (
          <p className="px-5 py-4 text-sm text-slate-400 italic">Add at least one workout before duplicating.</p>
        ) : (
          <form action={duplicateProgramAction.bind(null, programId)} className="p-5 flex flex-wrap items-end gap-3">
            <div>
              <label className={labelClass}>New date for {formatDate(data.workouts[0].date)}</label>
              <input name="newStartDate" type="date" required className={inputClass} />
            </div>
            <button type="submit" className={buttonPrimary}>
              Duplicate Program
            </button>
          </form>
        )}
      </Card>
    </div>
  );
}
