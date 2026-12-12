import Link from "next/link";
import { createPostAction, deletePostAction, togglePinPostAction } from "@/app/actions";
import { Card, CardHeader, Badge, inputClass, buttonPrimary } from "@/components/ui";
import { formatDate } from "@/lib/calc";

type Post = {
  id: number;
  body: string;
  pinned: boolean;
  createdAt: Date | string;
  authorUserId: number;
  authorName: string;
  authorRole: "COACH" | "ATHLETE";
  commentCount: number;
};

export function CommunityFeed({
  posts,
  basePath,
  currentUserId,
  isCoach,
}: {
  posts: Post[];
  basePath: string;
  currentUserId: number;
  isCoach: boolean;
}) {
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="Start a Discussion" subtitle="Share something with the whole community." />
        <form action={createPostAction} className="p-5 space-y-3">
          <textarea
            name="body"
            required
            rows={3}
            placeholder="What's on your mind?"
            className={`${inputClass} resize-none`}
          />
          <div className="flex justify-end">
            <button type="submit" className={buttonPrimary}>
              Post
            </button>
          </div>
        </form>
      </Card>

      {posts.length === 0 && (
        <Card className="px-5 py-8 text-center">
          <p className="text-sm text-slate-400 italic">No posts yet — be the first to start a discussion.</p>
        </Card>
      )}

      <div className="space-y-3">
        {posts.map((post) => {
          const canDelete = isCoach || post.authorUserId === currentUserId;
          return (
            <Card key={post.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-slate-900">{post.authorName}</span>
                  <Badge color={post.authorRole === "COACH" ? "sky" : "slate"}>
                    {post.authorRole === "COACH" ? "Coach" : "Athlete"}
                  </Badge>
                  {post.pinned && <Badge color="amber">Pinned</Badge>}
                  <span className="text-xs text-slate-400">{formatDate(post.createdAt)}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {isCoach && (
                    <form action={togglePinPostAction.bind(null, post.id, !post.pinned)}>
                      <button className="text-xs text-slate-400 hover:text-sky-600">
                        {post.pinned ? "Unpin" : "Pin"}
                      </button>
                    </form>
                  )}
                  {canDelete && (
                    <form action={deletePostAction.bind(null, post.id)}>
                      <button className="text-xs text-slate-400 hover:text-red-600">Delete</button>
                    </form>
                  )}
                </div>
              </div>
              <p className="text-sm text-slate-700 mt-3 whitespace-pre-wrap">{post.body}</p>
              <div className="mt-3">
                <Link href={`${basePath}/${post.id}`} className="text-xs font-medium text-sky-600 hover:text-sky-700">
                  {post.commentCount === 0 ? "Add a comment" : `${post.commentCount} comment${post.commentCount === 1 ? "" : "s"}`}
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
