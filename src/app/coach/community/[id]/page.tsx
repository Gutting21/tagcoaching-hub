import { notFound } from "next/navigation";
import { requireSession } from "@/lib/session";
import { getPostWithComments } from "@/lib/queries";
import { PostDetail } from "@/components/community/PostDetail";

export default async function CoachPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireSession("COACH");
  const postId = Number(id);
  if (!Number.isFinite(postId)) notFound();

  const result = await getPostWithComments(postId);
  if (!result) notFound();

  return (
    <PostDetail
      post={result.post}
      comments={result.comments}
      basePath="/coach/community"
      currentUserId={session.userId}
      isCoach
    />
  );
}
