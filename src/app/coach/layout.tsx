import { requireSession } from "@/lib/session";
import { getClientByUserId } from "@/lib/queries";
import { Nav } from "@/components/Nav";

const BASE_NAV_ITEMS = [
  { href: "/coach", label: "Dashboard" },
  { href: "/coach/clients", label: "Clients" },
  { href: "/coach/exercises", label: "Exercises" },
  { href: "/coach/programs", label: "Workout Builder" },
  { href: "/coach/groups", label: "Groups" },
  { href: "/coach/community", label: "Community" },
  { href: "/coach/leaderboards", label: "Leaderboards" },
  { href: "/coach/settings", label: "Settings" },
];

export default async function CoachLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession("COACH");
  const selfClient = await getClientByUserId(session.userId);
  const navItems = selfClient
    ? [...BASE_NAV_ITEMS, { href: "/athlete", label: "View as Client" }]
    : BASE_NAV_ITEMS;

  return (
    <div className="min-h-screen bg-slate-50">
      <Nav brand="Coaching Hub" items={navItems} userName={session.name} />
      <main className="max-w-[1800px] mx-auto px-4 sm:px-6 py-6">{children}</main>
    </div>
  );
}
