import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/session";
import { getClientDetail, getActiveAssignment, getProgramWithWorkouts, getPrograms, getExercises } from "@/lib/queries";
import { assignProgramAction, createPersonalProgramAction } from "@/app/actions";
import { Card, CardHeader, EmptyState, inputClass, labelClass, buttonPrimary, buttonSecondary } from "@/components/ui";
import { CalendarBuilder, type DayData } from "@/components/CalendarBuilder";
import { todayIso } from "@/lib/calendar";

export default async function ClientCalendarPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ month?: string }>;
}) {
  const { id } = await params;
  const clientId = Number(id);
  await requireSession("COACH");
  const client = await getClientDetail(clientId);
  if (!client) notFound();

  const activeAssignment = await getActiveAssignment(clientId);
  const { month: monthParam } = await searchParams;
  const month = monthParam || todayIso().slice(0, 7);

  return (
    <div className="space-y-5">
      <div>
        <Link href={`/coach/clients/${clientId}`} className="text-sm text-sky-600 hover:text-sky-700">
          ← {client.name}
        </Link>
        <h1 className="text-xl font-semibold text-slate-900 mt-1">{client.name}&apos;s Calendar</h1>
      </div>

      {!activeAssignment ? (
        <NoActiveProgram clientId={clientId} clientName={client.name} />
      ) : (
        <ActiveProgramCalendar clientId={clientId} programId={activeAssignment.programId} month={month} />
      )}
    </div>
  );
}

async function ActiveProgramCalendar({ clientId, programId, month }: { clientId: number; programId: number; month: string }) {
  const data = await getProgramWithWorkouts(programId);
  if (!data) return <Card><EmptyState message="That program couldn't be found." /></Card>;
  const exercisesList = await getExercises();

  const days: Record<string, DayData> = {};
  for (const w of data.workouts) {
    days[String(w.date)] = { workoutId: w.id, title: w.title, blocks: w.blocks };
  }

  const basePath = `/coach/clients/${clientId}/calendar`;

  return (
    <div className="space-y-5">
      <Card className="p-5 flex items-center justify-between flex-wrap gap-2">
        <div>
          <p className="text-xs font-medium text-slate-500">Active Program</p>
          <p className="text-sm font-semibold text-slate-900">{data.program.name}</p>
        </div>
        <Link href={`/coach/programs/${programId}`} className="text-sm text-sky-600 hover:text-sky-700">
          Manage program settings →
        </Link>
      </Card>
      <CalendarBuilder
        programId={programId}
        month={month}
        basePath={basePath}
        dayEditorBase={`/coach/programs/${programId}/day`}
        backParam={`${basePath}?month=${month}`}
        days={days}
        exercisesList={exercisesList}
      />
    </div>
  );
}

async function NoActiveProgram({ clientId, clientName }: { clientId: number; clientName: string }) {
  const programsList = await getPrograms();

  return (
    <div className="space-y-5">
      <Card>
        <EmptyState message={`${clientName} has no active program yet. Start a new one from scratch, or assign an existing one below.`} />
      </Card>

      <Card>
        <CardHeader title="Start a New Program" subtitle={`Build a calendar from scratch, just for ${clientName}`} />
        <form action={createPersonalProgramAction.bind(null, clientId)} className="p-5 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[220px]">
            <label className={labelClass}>Program Name</label>
            <input name="name" defaultValue={`${clientName}'s Program`} required className={inputClass} />
          </div>
          <button type="submit" className={buttonPrimary}>
            Create &amp; Open Calendar
          </button>
        </form>
      </Card>

      {programsList.length > 0 && (
        <Card>
          <CardHeader title="Or Assign an Existing Program" subtitle="Starts today" />
          <form action={assignProgramAction} className="p-5 flex flex-wrap items-end gap-3">
            <input type="hidden" name="clientId" value={clientId} />
            <div className="flex-1 min-w-[220px]">
              <label className={labelClass}>Program</label>
              <select name="programId" required className={inputClass}>
                {programsList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className={buttonSecondary}>
              Assign
            </button>
          </form>
        </Card>
      )}
    </div>
  );
}
