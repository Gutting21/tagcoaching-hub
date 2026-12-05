import Link from "next/link";
import { requireSession } from "@/lib/session";
import { getClientsForCoach } from "@/lib/queries";
import { Card, Badge, statusColor, EmptyState, buttonPrimary } from "@/components/ui";

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const session = await requireSession("COACH");
  const { q = "", status = "" } = await searchParams;
  const clientRows = await getClientsForCoach(session.userId, { search: q, status: status || undefined });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Clients</h1>
          <p className="text-sm text-slate-500 mt-1">Search, filter, and manage your athlete roster.</p>
        </div>
        <Link href="/coach/clients/new" className={buttonPrimary}>
          + Add Client
        </Link>
      </div>

      <form className="flex flex-wrap gap-3" method="get">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search by name, email, or goal..."
          className="flex-1 min-w-[220px] rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <select
          name="status"
          defaultValue={status}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="ON_HOLD">On Hold</option>
          <option value="INACTIVE">Inactive</option>
        </select>
        <button type="submit" className="rounded-lg bg-slate-900 text-white text-sm font-medium px-4 py-2 hover:bg-slate-800">
          Search
        </button>
      </form>

      <Card>
        {clientRows.length === 0 ? (
          <EmptyState message="No clients match your search." />
        ) : (
          <div className="divide-y divide-slate-100">
            {clientRows.map((c) => (
              <Link
                key={c.clientId}
                href={`/coach/clients/${c.clientId}`}
                className="flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">{c.name}</p>
                  <p className="text-xs text-slate-500">{c.email}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{c.goal}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 hidden sm:inline">{c.currentProgram ?? "No active program"}</span>
                  <Badge color={statusColor(c.status)}>{c.status}</Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
