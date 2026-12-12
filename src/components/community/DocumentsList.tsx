import { deleteDocumentAction, uploadDocumentAction } from "@/app/actions";
import { Card, CardHeader, Badge, inputClass, labelClass, buttonPrimary } from "@/components/ui";
import { formatDate } from "@/lib/calc";

type Doc = {
  id: number;
  title: string;
  description: string | null;
  fileUrl: string;
  fileName: string;
  category: string | null;
  createdAt: Date | string;
};

export function DocumentsList({ documents, isCoach }: { documents: Doc[]; isCoach: boolean }) {
  return (
    <div className="space-y-5">
      {isCoach && (
        <Card>
          <CardHeader title="Upload a Resource" subtitle="PDFs, guides, templates — anything clients can download." />
          <form action={uploadDocumentAction} className="p-5 grid sm:grid-cols-2 gap-3 items-end" encType="multipart/form-data">
            <div>
              <label className={labelClass}>Title *</label>
              <input name="title" required className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>File *</label>
              <input name="file" type="file" required className={`${inputClass} py-1.5`} />
            </div>
            <div>
              <label className={labelClass}>Category</label>
              <input name="category" className={inputClass} placeholder="Nutrition" />
            </div>
            <div>
              <label className={labelClass}>Description</label>
              <input name="description" className={inputClass} />
            </div>
            <button type="submit" className={buttonPrimary}>
              Upload
            </button>
          </form>
        </Card>
      )}

      {documents.length === 0 ? (
        <Card className="px-5 py-8 text-center">
          <p className="text-sm text-slate-400 italic">No resources posted yet.</p>
        </Card>
      ) : (
        <Card>
          <CardHeader title={`Resources (${documents.length})`} />
          <div className="divide-y divide-slate-50">
            {documents.map((doc) => (
              <div key={doc.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-slate-900 truncate">{doc.title}</span>
                    {doc.category && <Badge>{doc.category}</Badge>}
                    <span className="text-xs text-slate-400">{formatDate(doc.createdAt)}</span>
                  </div>
                  {doc.description && <p className="text-xs text-slate-500 mt-0.5">{doc.description}</p>}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-sky-600 hover:text-sky-700"
                  >
                    Download
                  </a>
                  {isCoach && (
                    <form action={deleteDocumentAction.bind(null, doc.id)}>
                      <button className="text-xs text-slate-400 hover:text-red-600">Delete</button>
                    </form>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
