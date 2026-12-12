import { requireAthleteViewAccess } from "@/lib/session";
import { getCommunityDocuments } from "@/lib/queries";
import { CommunitySubNav } from "@/components/community/CommunitySubNav";
import { DocumentsList } from "@/components/community/DocumentsList";

export default async function AthleteResourcesPage() {
  await requireAthleteViewAccess();
  const documents = await getCommunityDocuments();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Community</h1>
        <p className="text-sm text-slate-500 mt-1">Connect with your coach and other athletes.</p>
      </div>
      <CommunitySubNav base="/athlete/community" />
      <DocumentsList documents={documents} isCoach={false} />
    </div>
  );
}
