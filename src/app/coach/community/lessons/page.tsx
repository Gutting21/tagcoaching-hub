import { requireSession } from "@/lib/session";
import { getLessons } from "@/lib/queries";
import { CommunitySubNav } from "@/components/community/CommunitySubNav";
import { LessonsGrid } from "@/components/community/LessonsGrid";

export default async function CoachLessonsPage() {
  await requireSession("COACH");
  const lessons = await getLessons();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Community</h1>
        <p className="text-sm text-slate-500 mt-1">Discussion, lessons, and resources for your clients.</p>
      </div>
      <CommunitySubNav base="/coach/community" />
      <LessonsGrid lessons={lessons} isCoach />
    </div>
  );
}
