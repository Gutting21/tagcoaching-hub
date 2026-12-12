import Link from "next/link";
import { Card, buttonSecondary } from "@/components/ui";
import { todayIso, shiftMonth, monthLabel, getMonthGridDays, isSameMonth, dayOfMonth } from "@/lib/calendar";

const WEEKDAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export type CalendarWorkout = {
  title: string | null;
  exercises: { id: number }[];
};

/**
 * A real month-grid calendar for a program's dated workouts. Shared between
 * the generic Workout Builder program page and a client's own calendar page
 * so both render identically — only where "prev/next month" and "open a day"
 * actually link to differs between the two callers.
 */
export function ProgramCalendarGrid({
  month,
  workoutsByDate,
  monthHref,
  dayHref,
}: {
  month: string;
  workoutsByDate: Map<string, CalendarWorkout>;
  monthHref: (month: string) => string;
  dayHref: (iso: string) => string;
}) {
  const today = todayIso();
  const gridDays = getMonthGridDays(month);
  const weeks: string[][] = [];
  for (let i = 0; i < gridDays.length; i += 7) weeks.push(gridDays.slice(i, i + 7));

  return (
    <Card>
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <Link href={monthHref(shiftMonth(month, -1))} className={buttonSecondary}>
          ← Prev
        </Link>
        <h2 className="text-sm font-semibold text-slate-900">{monthLabel(month)}</h2>
        <Link href={monthHref(shiftMonth(month, 1))} className={buttonSecondary}>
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
                  href={dayHref(iso)}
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
  );
}
