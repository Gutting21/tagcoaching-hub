import Link from "next/link";
import { createCommentAction, deleteCommentAction, deletePostAction, togglePinPostAction } from "@/app/actions";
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
};

type Comment = {
  id: number;
  body: string;
  createdAt: Date | string;
  authorUserId: number;
  authorName: string;
  authorRole: "COACH" | "ATHLETE";
};

export function PostDetail({
  post,
  comments,
  basePath,
  currentUserId,
  isCoach,
}: {
  post: Post;
  comments: Comment[];
  basePath: string;
  currentUserId: number;
  isCoach: boolean;
}) {
  const canDeletePost = isCoach || post.authorUserId === currentUserId;

  return (
    <div className="space-y-5">
      <Link href={basePath} className="text-sm font-medium text-sky-600 hover:text-sky-700">
        ← Back to discussion
      </Link>

      <Card className="p-5">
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
            {canDeletePost && (
              <form action={deletePostAction.bind(null, post.id)}>
                <button className="text-xs text-slate-400 hover:text-red-600">Delete</button>
              </form>
            )}
          </div>
        </div>
        <p className="text-sm text-slate-700 mt-3 whitespace-pre-wrap">{post.body}</p>
      </Card>

      <Card>
        <CardHeader title={`Comments (${comments.length})`} />
        <form action={createCommentAction.bind(null, post.id)} className="p-5 flex flex-col sm:flex-row gap-3 border-b border-slate-100">
          <input name="body" required placeholder="Write a comment..." className={`${inputClass} flex-1`} />
          <button type="submit" className={buttonPrimary}>
            Comment
          </button>
        </form>
        {comments.length === 0 ? (
          <p className="text-sm text-slate-400 italic px-5 py-6 text-center">No comments yet.</p>
        ) : (
          <div className="divide-y divide-slate-50">
            {comments.map((c) => {
              const canDelete = isCoach || c.authorUserId === currentUserId;
              return (
                <div key={c.id} className="px-5 py-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-slate-900">{c.authorName}</span>
                      <Badge color={c.authorRole === "COACH" ? "sky" : "slate"}>
                        {c.authorRole === "COACH" ? "Coach" : "Athlete"}
                      </Badge>
                      <span className="text-xs text-slate-400">{formatDate(c.createdAt)}</span>
                    </div>
                    <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">{c.body}</p>
                  </div>
                  {canDelete && (
                    <form action={deleteCommentAction.bind(null, c.id, post.id)}>
                      <button className="text-xs text-slate-400 hover:text-red-600 shrink-0">Delete</button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
