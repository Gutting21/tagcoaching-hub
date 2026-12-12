import { createLessonAction, deleteLessonAction } from "@/app/actions";
import { Card, CardHeader, Badge, inputClass, labelClass, buttonPrimary } from "@/components/ui";
import { getEmbedUrl, formatDate } from "@/lib/calc";

type Lesson = {
  id: number;
  title: string;
  description: string | null;
  videoUrl: string;
  category: string | null;
  createdAt: Date | string;
};

export function LessonsGrid({ lessons, isCoach }: { lessons: Lesson[]; isCoach: boolean }) {
  return (
    <div className="space-y-5">
      {isCoach && (
        <Card>
          <CardHeader title="Add a Lesson" subtitle="Paste a YouTube, Vimeo, or Loom link." />
          <form action={createLessonAction} className="p-5 grid sm:grid-cols-2 gap-3 items-end">
            <div>
              <label className={labelClass}>Title *</label>
              <input name="title" required className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Video URL *</label>
              <input name="videoUrl" required placeholder="https://youtube.com/watch?v=..." className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Category</label>
              <input name="category" className={inputClass} placeholder="Nutrition" />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Description</label>
              <input name="description" className={inputClass} />
            </div>
            <button type="submit" className={buttonPrimary}>
              Add Lesson
            </button>
          </form>
        </Card>
      )}

      {lessons.length === 0 ? (
        <Card className="px-5 py-8 text-center">
          <p className="text-sm text-slate-400 italic">No lessons posted yet.</p>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {lessons.map((lesson) => {
            const embedUrl = getEmbedUrl(lesson.videoUrl);
            return (
              <Card key={lesson.id} className="overflow-hidden">
                <div className="aspect-video bg-slate-900">
                  {embedUrl ? (
                    <iframe
                      src={embedUrl}
                      title={lesson.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <a
                      href={lesson.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center h-full text-sm text-sky-300 hover:text-sky-200"
                    >
                      Watch video ↗
                    </a>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{lesson.title}</h3>
                    {isCoach && (
                      <form action={deleteLessonAction.bind(null, lesson.id)}>
                        <button className="text-xs text-slate-400 hover:text-red-600 shrink-0">Delete</button>
                      </form>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    {lesson.category && <Badge>{lesson.category}</Badge>}
                    <span className="text-xs text-slate-400">{formatDate(lesson.createdAt)}</span>
                  </div>
                  {lesson.description && <p className="text-xs text-slate-500 mt-2">{lesson.description}</p>}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
