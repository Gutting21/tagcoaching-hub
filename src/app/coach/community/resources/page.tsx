import { requireSession } from "@/lib/session";
import { getCommunityDocuments } from "@/lib/queries";
import { CommunitySubNav } from "@/components/community/CommunitySubNav";
import { DocumentsList } from "@/components/community/DocumentsList";

export default async function CoachResourcesPage() {
  await requireSession("COACH");
  const documents = await getCommunityDocuments();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Community</h1>
        <p className="text-sm text-slate-500 mt-1">Discussion, lessons, and resources for your clients.</p>
      </div>
      <CommunitySubNav base="/coach/community" />
      <DocumentsList documents={documents} isCoach />
    </div>
  );
}
