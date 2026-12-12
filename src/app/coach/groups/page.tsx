import Link from "next/link";
import { requireSession } from "@/lib/session";
import { getGroupsForCoach } from "@/lib/queries";
import { createGroupAction } from "@/app/actions";
import { Card, CardHeader, EmptyState, inputClass, labelClass, buttonPrimary } from "@/components/ui";

export default async function GroupsPage() {
  const session = await requireSession("COACH");
  const groups = await getGroupsForCoach(session.userId);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Groups</h1>
        <p className="text-sm text-slate-500 mt-1">
          Tag clients into named groups — like a team or cohort — so you can assign a program to everyone at once.
        </p>
      </div>

      <Card>
        <CardHeader title="Create a Group" />
        <form action={createGroupAction} className="p-5 flex items-end gap-3">
          <div className="flex-1">
            <label className={labelClass}>Group Name</label>
            <input name="name" required className={inputClass} placeholder="Varsity Soccer" />
          </div>
          <button type="submit" className={buttonPrimary}>
            Create Group
          </button>
        </form>
      </Card>

      <Card>
        {groups.length === 0 ? (
          <EmptyState message="No groups yet. Create one above." />
        ) : (
          <div className="divide-y divide-slate-100">
            {groups.map((g) => (
              <Link
                key={g.id}
                href={`/coach/groups/${g.id}`}
                className="flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition"
              >
                <p className="text-sm font-medium text-slate-900">{g.name}</p>
                <span className="text-xs text-slate-500">
                  {g.memberCount} member{g.memberCount === 1 ? "" : "s"}
                </span>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
