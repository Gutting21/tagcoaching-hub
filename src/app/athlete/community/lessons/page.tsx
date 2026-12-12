import { requireAthleteViewAccess } from "@/lib/session";
import { getLessons } from "@/lib/queries";
import { CommunitySubNav } from "@/components/community/CommunitySubNav";
import { LessonsGrid } from "@/components/community/LessonsGrid";

export default async function AthleteLessonsPage() {
  await requireAthleteViewAccess();
  const lessons = await getLessons();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Community</h1>
        <p className="text-sm text-slate-500 mt-1">Connect with your coach and other athletes.</p>
      </div>
      <CommunitySubNav base="/athlete/community" />
      <LessonsGrid lessons={lessons} isCoach={false} />
    </div>
  );
}
