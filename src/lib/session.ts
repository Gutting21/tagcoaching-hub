import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken, type SessionPayload } from "./auth";
import { getClientByUserId } from "./queries";

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireSession(role?: "COACH" | "ATHLETE"): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (role && session.role !== role) {
    redirect(session.role === "COACH" ? "/coach" : "/athlete");
  }
  return session;
}

/**
 * Gates the /athlete/* area. Normal athletes pass through as usual. A coach
 * also passes through here (rather than being bounced to /coach) so a coach
 * who has linked their own client profile (coachId === userId) can switch
 * into "view as client" mode using the exact same login. getCurrentClient()
 * is what actually confirms a linked client profile exists.
 */
export async function requireAthleteViewAccess(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "ATHLETE" && session.role !== "COACH") {
    redirect("/login");
  }
  return session;
}
