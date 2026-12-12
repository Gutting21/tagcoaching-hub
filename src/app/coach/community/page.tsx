import { requireSession } from "@/lib/session";
import { getCommunityPosts } from "@/lib/queries";
import { CommunitySubNav } from "@/components/community/CommunitySubNav";
import { CommunityFeed } from "@/components/community/CommunityFeed";

export default async function CoachCommunityPage() {
  const session = await requireSession("COACH");
  const posts = await getCommunityPosts();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Community</h1>
        <p className="text-sm text-slate-500 mt-1">Discussion, lessons, and resources for your clients.</p>
      </div>
      <CommunitySubNav base="/coach/community" />
      <CommunityFeed posts={posts} basePath="/coach/community" currentUserId={session.userId} isCoach />
    </div>
  );
}
