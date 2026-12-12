import { notFound } from "next/navigation";
import { requireSession } from "@/lib/session";
import { getGroupWithMembers, getClientsForCoach, getPrograms } from "@/lib/queries";
import {
  addClientToGroupAction,
  removeClientFromGroupAction,
  deleteGroupAction,
  assignProgramToGroupAction,
} from "@/app/actions";
import { Card, CardHeader, EmptyState, inputClass, labelClass, buttonPrimary, buttonSecondary } from "@/components/ui";

export default async function GroupDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const groupId = Number(id);
  const session = await requireSession("COACH");
  const data = await getGroupWithMembers(groupId);
  if (!data || data.group.coachId !== session.userId) notFound();
  const allClients = await getClientsForCoach(session.userId);
  const programsList = await getPrograms();
  const memberIds = new Set(data.members.map((m) => m.clientId));
  const availableClients = allClients.filter((c) => !memberIds.has(c.clientId));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-900">{data.group.name}</h1>
        <form action={deleteGroupAction.bind(null, groupId)}>
          <button className="text-xs text-slate-400 hover:text-red-600">Delete Group</button>
        </form>
      </div>

      <Card>
        <CardHeader
          title="Assign a Program to This Group"
          subtitle="Creates an assignment for every current member, all starting today."
        />
        {programsList.length === 0 ? (
          <p className="px-5 py-4 text-sm text-slate-400 italic">Create a program first.</p>
        ) : (
          <form action={assignProgramToGroupAction} className="p-5 flex items-end gap-3">
            <input type="hidden" name="groupId" value={groupId} />
            <div className="flex-1">
              <label className={labelClass}>Program</label>
              <select name="programId" required className={inputClass}>
                {programsList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className={buttonPrimary} disabled={data.members.length === 0}>
              Assign to Group
            </button>
          </form>
        )}
      </Card>

      <Card>
        <CardHeader title="Members" subtitle={`${data.members.length} client${data.members.length === 1 ? "" : "s"}`} />
        {data.members.length === 0 ? (
          <EmptyState message="No members yet. Add clients below." />
        ) : (
          <div className="divide-y divide-slate-100">
            {data.members.map((m) => (
              <div key={m.clientId} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{m.name}</p>
                  <p className="text-xs text-slate-500">{m.email}</p>
                </div>
                <form action={removeClientFromGroupAction.bind(null, groupId, m.clientId)}>
                  <button className="text-xs text-slate-400 hover:text-red-600">Remove</button>
                </form>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <CardHeader title="Add a Client" />
        {availableClients.length === 0 ? (
          <EmptyState message="All of your clients are already in this group." />
        ) : (
          <form action={addClientToGroupAction.bind(null, groupId)} className="p-5 flex items-end gap-3">
            <div className="flex-1">
              <label className={labelClass}>Client</label>
              <select name="clientId" required className={inputClass}>
                {availableClients.map((c) => (
                  <option key={c.clientId} value={c.clientId}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className={buttonSecondary}>
              Add to Group
            </button>
          </form>
        )}
      </Card>
    </div>
  );
}
