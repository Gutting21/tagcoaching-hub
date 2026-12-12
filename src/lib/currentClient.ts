import "server-only";
import { redirect } from "next/navigation";
import { requireAthleteViewAccess } from "./session";
import { getClientByUserId } from "./queries";

export async function getCurrentClient() {
  const session = await requireAthleteViewAccess();
  const client = await getClientByUserId(session.userId);
  if (!client) {
    // A coach with no linked client profile landed here (e.g. followed an old
    // link) — send them back to their own dashboard instead of /login, since
    // they are legitimately signed in.
    redirect(session.role === "COACH" ? "/coach" : "/login");
  }
  return { session, client };
}
