import { createClientAction } from "@/app/actions";
import { Card, CardHeader, inputClass, labelClass, buttonPrimary } from "@/components/ui";

export default function NewClientPage() {
  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Add a Client</h1>
        <p className="text-sm text-slate-500 mt-1">
          This creates a login for your client so they can log their own training, nutrition, and habits.
        </p>
      </div>
      <Card>
        <CardHeader title="Client Details" />
        <form action={createClientAction} className="p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Full Name *</label>
              <input name="name" required className={inputClass} placeholder="Jamie Lee" />
            </div>
            <div>
              <label className={labelClass}>Email *</label>
              <input name="email" type="email" required className={inputClass} placeholder="jamie@example.com" />
            </div>
          </div>
          <div>
            <label className={labelClass}>Temporary Password</label>
            <input name="tempPassword" className={inputClass} placeholder="welcome123" />
            <p className="text-xs text-slate-400 mt-1">Share this with your client so they can log in and change it later.</p>
          </div>
          <div>
            <label className={labelClass}>Goal</label>
            <input name="goal" className={inputClass} placeholder="Fat loss + general strength" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Date of Birth</label>
              <input name="dob" type="date" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Start Date</label>
              <input name="startDate" type="date" className={inputClass} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Emergency Contact Name</label>
              <input name="emergencyContactName" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Emergency Contact Phone</label>
              <input name="emergencyContactPhone" className={inputClass} />
            </div>
          </div>
          <div>
            <label className={labelClass}>Medical / Injury Notes</label>
            <textarea name="medicalNotes" rows={2} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Coach Notes</label>
            <textarea name="coachNotes" rows={2} className={inputClass} />
          </div>
          <button type="submit" className={buttonPrimary}>
            Create Client
          </button>
        </form>
      </Card>
    </div>
  );
}
