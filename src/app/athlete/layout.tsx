import { requireSession } from "@/lib/session";
import { Nav } from "@/components/Nav";

const NAV_ITEMS = [
  { href: "/athlete", label: "Dashboard" },
  { href: "/athlete/training", label: "Training" },
  { href: "/athlete/nutrition", label: "Nutrition" },
  { href: "/athlete/habits", label: "Habits" },
  { href: "/athlete/metrics", label: "Check-in" },
  { href: "/athlete/history", label: "My PRs" },
  { href: "/athlete/community", label: "Community" },
  { href: "/athlete/leaderboards", label: "Leaderboards" },
  { href: "/athlete/settings", label: "Settings" },
];

export default async function AthleteLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession("ATHLETE");
  return (
    <div className="min-h-screen bg-slate-50">
      <Nav brand="Coaching Hub" items={NAV_ITEMS} userName={session.name} />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6">{children}</main>
    </div>
  );
}
