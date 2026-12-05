import "server-only";
import { db } from "@/db";
import { clients } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireSession } from "./session";

/**
 * Ensures the current session is allowed to read/write data for the given client:
 * either the coach who owns that client, or the athlete the client record belongs to.
 * Redirects to /login if there's no session; throws if access is denied.
 */
export async function requireClientAccess(clientId: number) {
  const session = await requireSession();
  const [client] = await db.select().from(clients).where(eq(clients.id, clientId)).limit(1);
  if (!client) throw new Error("Client not found.");

  if (session.role === "COACH" && client.coachId === session.userId) {
    return { session, client };
  }
  if (session.role === "ATHLETE" && client.userId === session.userId) {
    return { session, client };
  }
  throw new Error("Not authorized to access this client.");
}
