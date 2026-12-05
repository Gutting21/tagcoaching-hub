import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isCoachRoute = pathname.startsWith("/coach");
  const isAthleteRoute = pathname.startsWith("/athlete");
  if (!isCoachRoute && !isAthleteRoute) return NextResponse.next();

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    const url = new URL("/login", req.url);
    return NextResponse.redirect(url);
  }
  if (isCoachRoute && session.role !== "COACH") {
    return NextResponse.redirect(new URL("/athlete", req.url));
  }
  if (isAthleteRoute && session.role !== "ATHLETE") {
    return NextResponse.redirect(new URL("/coach", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/coach/:path*", "/athlete/:path*"],
};
