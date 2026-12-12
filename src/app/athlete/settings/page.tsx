import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAthleteViewAccess } from "@/lib/session";
import { AccountSettingsForm } from "@/components/AccountSettingsForm";

export default async function AthleteSettingsPage() {
  const session = await requireAthleteViewAccess();
  const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Manage your account.</p>
      </div>
      <AccountSettingsForm initialName={user?.name ?? session.name} initialEmail={user?.email ?? session.email} />
    </div>
  );
}
