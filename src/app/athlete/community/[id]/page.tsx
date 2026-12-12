import { notFound } from "next/navigation";
import { requireAthleteViewAccess } from "@/lib/session";
import { getPostWithComments } from "@/lib/queries";
import { PostDetail } from "@/components/community/PostDetail";

export default async function AthletePostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireAthleteViewAccess();
  const postId = Number(id);
  if (!Number.isFinite(postId)) notFound();

  const result = await getPostWithComments(postId);
  if (!result) notFound();

  return (
    <PostDetail
      post={result.post}
      comments={result.comments}
      basePath="/athlete/community"
      currentUserId={session.userId}
      isCoach={false}
    />
  );
}
