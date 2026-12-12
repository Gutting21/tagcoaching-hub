import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/session";
import { getProgramWithWorkouts } from "@/lib/queries";
import { duplicateProgramAction } from "@/app/actions";
import { Card, CardHeader, inputClass, labelClass, buttonPrimary, buttonSecondary } from "@/components/ui";
import { todayIso, shiftMonth, monthLabel, getMonthGridDays, isSameMonth, dayOfMonth } from "@/lib/calendar";
import { formatDate } from "@/lib/calc";

const WEEKDAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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
  const today = todayIso();
  const month = monthParam || today.slice(0, 7);

  const workoutsByDate = new Map(data.workouts.map((w) => [String(w.date), w]));
  const gridDays = getMonthGridDays(month);
  const weeks: string[][] = [];
  for (let i = 0; i < gridDays.length; i += 7) weeks.push(gridDays.slice(i, i + 7));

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

      <Card>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <Link href={`/coach/programs/${programId}?month=${shiftMonth(month, -1)}`} className={buttonSecondary}>
            ← Prev
          </Link>
          <h2 className="text-sm font-semibold text-slate-900">{monthLabel(month)}</h2>
          <Link href={`/coach/programs/${programId}?month=${shiftMonth(month, 1)}`} className={buttonSecondary}>
            Next →
          </Link>
        </div>
        <div className="grid grid-cols-7 text-xs font-medium text-slate-500 border-b border-slate-100">
          {WEEKDAY_HEADERS.map((d) => (
            <div key={d} className="px-2 py-2 text-center">
              {d}
            </div>
          ))}
        </div>
        <div className="divide-y divide-slate-100">
          {weeks.map((week, wi) => (
            <div key={wi} className="grid grid-cols-7 divide-x divide-slate-100">
              {week.map((iso) => {
                const workout = workoutsByDate.get(iso);
                const inMonth = isSameMonth(iso, month);
                const isToday = iso === today;
                const exerciseCount = workout?.exercises.length ?? 0;
                return (
                  <Link
                    key={iso}
                    href={`/coach/programs/${programId}/day?date=${iso}`}
                    className={`min-h-[92px] p-2 flex flex-col gap-1 hover:bg-sky-50 transition ${
                      inMonth ? "bg-white" : "bg-slate-50"
                    }`}
                  >
                    <span
                      className={`text-xs w-fit ${
                        isToday
                          ? "inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-600 text-white"
                          : inMonth
                          ? "text-slate-600"
                          : "text-slate-300"
                      }`}
                    >
                      {dayOfMonth(iso)}
                    </span>
                    {exerciseCount > 0 && (
                      <div className="space-y-0.5">
                        {workout?.title && <p className="text-[11px] font-medium text-slate-700 truncate">{workout.title}</p>}
                        <p className="text-[11px] text-sky-700 truncate">
                          {exerciseCount} exercise{exerciseCount === 1 ? "" : "s"}
                        </p>
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </Card>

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
