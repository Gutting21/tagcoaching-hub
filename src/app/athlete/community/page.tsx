import { requireAthleteViewAccess } from "@/lib/session";
import { getCommunityPosts } from "@/lib/queries";
import { CommunitySubNav } from "@/components/community/CommunitySubNav";
import { CommunityFeed } from "@/components/community/CommunityFeed";

export default async function AthleteCommunityPage() {
  const session = await requireAthleteViewAccess();
  const posts = await getCommunityPosts();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Community</h1>
        <p className="text-sm text-slate-500 mt-1">Connect with your coach and other athletes.</p>
      </div>
      <CommunitySubNav base="/athlete/community" />
      <CommunityFeed posts={posts} basePath="/athlete/community" currentUserId={session.userId} isCoach={false} />
    </div>
  );
}
