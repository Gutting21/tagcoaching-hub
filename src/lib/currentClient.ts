import "server-only";
import { redirect } from "next/navigation";
import { requireSession } from "./session";
import { getClientByUserId } from "./queries";

export async function getCurrentClient() {
  const session = await requireSession("ATHLETE");
  const client = await getClientByUserId(session.userId);
  if (!client) redirect("/login");
  return { session, client };
}
