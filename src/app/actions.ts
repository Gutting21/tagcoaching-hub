"use server";

import { db } from "@/db";
import {
  users,
  clients,
  exercises,
  programs,
  programDays,
  programExercises,
  assignments,
  trainingLogs,
  nutritionLogs,
  habitLogs,
  bodyMetrics,
  communityPosts,
  communityComments,
  lessons,
  communityDocuments,
} from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";
import { requireClientAccess } from "@/lib/authz";
import { hashPassword } from "@/lib/auth";

function str(v: FormDataEntryValue | null): string {
  return typeof v === "string" ? v.trim() : "";
}
function num(v: FormDataEntryValue | null): number | null {
  const s = str(v);
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

// ---------------- Coach: Clients ----------------

export async function createClientAction(formData: FormData) {
  const session = await requireSession("COACH");
  const name = str(formData.get("name"));
  const email = str(formData.get("email")).toLowerCase();
  const goal = str(formData.get("goal"));
  const tempPassword = str(formData.get("tempPassword")) || "welcome123";
  if (!name || !email) throw new Error("Name and email are required.");

  const passwordHash = await hashPassword(tempPassword);
  const [user] = await db.insert(users).values({ email, name, passwordHash, role: "ATHLETE" }).returning();
  const [client] = await db
    .insert(clients)
    .values({
      userId: user.id,
      coachId: session.userId,
      goal,
      status: "ACTIVE",
      startDate: str(formData.get("startDate")) || null,
      dob: str(formData.get("dob")) || null,
      emergencyContactName: str(formData.get("emergencyContactName")),
      emergencyContactPhone: str(formData.get("emergencyContactPhone")),
      medicalNotes: str(formData.get("medicalNotes")),
      coachNotes: str(formData.get("coachNotes")),
    })
    .returning();

  revalidatePath("/coach/clients");
  redirect(`/coach/clients/${client.id}`);
}

export async function updateClientAction(clientId: number, formData: FormData) {
  const { session, client } = await requireClientAccess(clientId);
  if (session.role !== "COACH") throw new Error("Only coaches can edit client profiles.");

  await db
    .update(clients)
    .set({
      goal: str(formData.get("goal")),
      status: (str(formData.get("status")) || "ACTIVE") as "ACTIVE" | "ON_HOLD" | "INACTIVE",
      dob: str(formData.get("dob")) || null,
      startDate: str(formData.get("startDate")) || null,
      emergencyContactName: str(formData.get("emergencyContactName")),
      emergencyContactPhone: str(formData.get("emergencyContactPhone")),
      medicalNotes: str(formData.get("medicalNotes")),
      coachNotes: str(formData.get("coachNotes")),
    })
    .where(eq(clients.id, client.id));

  revalidatePath(`/coach/clients/${clientId}`);
  revalidatePath("/coach/clients");
}

export async function resetClientPasswordAction(clientId: number, formData: FormData) {
  const { session, client } = await requireClientAccess(clientId);
  if (session.role !== "COACH") throw new Error("Only coaches can reset a client's password.");

  const newPassword = str(formData.get("newPassword"));
  if (!newPassword || newPassword.length < 6) {
    throw new Error("New password must be at least 6 characters.");
  }

  const passwordHash = await hashPassword(newPassword);
  await db.update(users).set({ passwordHash }).where(eq(users.id, client.userId));

  revalidatePath(`/coach/clients/${clientId}`);
}

// ---------------- Coach: Exercise Library ----------------

export async function createExerciseAction(formData: FormData) {
  await requireSession("COACH");
  await db.insert(exercises).values({
    name: str(formData.get("name")),
    category: str(formData.get("category")),
    muscleGroup: str(formData.get("muscleGroup")),
    equipment: str(formData.get("equipment")),
    measurementType: (str(formData.get("measurementType")) || "WEIGHT_REPS") as any,
    videoLink: str(formData.get("videoLink")),
    cues: str(formData.get("cues")),
  });
  revalidatePath("/coach/exercises");
}

export async function updateExerciseVideoAction(exerciseId: number, formData: FormData) {
  await requireSession("COACH");
  await db
    .update(exercises)
    .set({ videoLink: str(formData.get("videoLink")) })
    .where(eq(exercises.id, exerciseId));
  revalidatePath("/coach/exercises");
}

// ---------------- Coach: Workout Builder ----------------

export async function createProgramAction(formData: FormData) {
  await requireSession("COACH");
  const [program] = await db
    .insert(programs)
    .values({
      name: str(formData.get("name")),
      description: str(formData.get("description")),
      level: str(formData.get("level")),
    })
    .returning();
  revalidatePath("/coach/programs");
  redirect(`/coach/programs/${program.id}`);
}

export async function addProgramDayAction(programId: number, formData: FormData) {
  await requireSession("COACH");
  await db.insert(programDays).values({
    programId,
    week: num(formData.get("week")) ?? 1,
    day: num(formData.get("day")) ?? 1,
    dayLabel: str(formData.get("dayLabel")),
  });
  revalidatePath(`/coach/programs/${programId}`);
}

export async function addProgramExerciseAction(programDayId: number, programId: number, formData: FormData) {
  await requireSession("COACH");
  await db.insert(programExercises).values({
    programDayId,
    order: num(formData.get("order")) ?? 1,
    exerciseId: num(formData.get("exerciseId"))!,
    sets: num(formData.get("sets")) ?? 1,
    reps: str(formData.get("reps")) || "-",
    load: str(formData.get("load")),
    targetRpe: str(formData.get("targetRpe")),
    restSec: num(formData.get("restSec")),
    notes: str(formData.get("notes")),
  });
  revalidatePath(`/coach/programs/${programId}`);
}

export async function deleteProgramExerciseAction(id: number, programId: number) {
  await requireSession("COACH");
  await db.delete(programExercises).where(eq(programExercises.id, id));
  revalidatePath(`/coach/programs/${programId}`);
}

// ---------------- Coach: Program Assignments ----------------

export async function assignProgramAction(formData: FormData) {
  const session = await requireSession("COACH");
  const clientId = num(formData.get("clientId"))!;
  const programId = num(formData.get("programId"))!;
  const startDate = str(formData.get("startDate"));
  const { client } = await requireClientAccess(clientId);
  if (client.coachId !== session.userId) throw new Error("Not authorized.");

  // auto-complete any currently active assignment for this client
  await db
    .update(assignments)
    .set({ status: "COMPLETED", endDate: startDate })
    .where(and(eq(assignments.clientId, clientId), eq(assignments.status, "ACTIVE")));

  await db.insert(assignments).values({ clientId, programId, startDate, status: "ACTIVE" });
  revalidatePath(`/coach/clients/${clientId}`);
}

export async function updateAssignmentStatusAction(id: number, clientId: number, status: "ACTIVE" | "COMPLETED" | "PAUSED") {
  await requireClientAccess(clientId);
  await db.update(assignments).set({ status }).where(eq(assignments.id, id));
  revalidatePath(`/coach/clients/${clientId}`);
  revalidatePath("/athlete");
}

// ---------------- Shared: Training / Nutrition / Habits / Body Metrics ----------------
// Usable by a coach (logging on a client's behalf) or an athlete (logging for themselves).

export async function addTrainingLogAction(clientId: number, formData: FormData) {
  await requireClientAccess(clientId);
  await db.insert(trainingLogs).values({
    clientId,
    exerciseId: num(formData.get("exerciseId"))!,
    date: str(formData.get("date")),
    setNumber: num(formData.get("setNumber")) ?? 1,
    weight: num(formData.get("weight")),
    reps: num(formData.get("reps")),
    rpe: num(formData.get("rpe")),
    notes: str(formData.get("notes")),
  });
  revalidatePath(`/coach/clients/${clientId}`);
  revalidatePath("/athlete/training");
  revalidatePath("/athlete");
}

export async function deleteTrainingLogAction(id: number, clientId: number) {
  await requireClientAccess(clientId);
  await db.delete(trainingLogs).where(eq(trainingLogs.id, id));
  revalidatePath(`/coach/clients/${clientId}`);
  revalidatePath("/athlete/training");
}

export async function addNutritionLogAction(clientId: number, formData: FormData) {
  await requireClientAccess(clientId);
  await db.insert(nutritionLogs).values({
    clientId,
    date: str(formData.get("date")),
    meal: str(formData.get("meal")) as any,
    description: str(formData.get("description")),
    calories: num(formData.get("calories")) ?? 0,
    protein: num(formData.get("protein")) ?? 0,
    carbs: num(formData.get("carbs")) ?? 0,
    fat: num(formData.get("fat")) ?? 0,
    water: num(formData.get("water")) ?? 0,
    notes: str(formData.get("notes")),
  });
  revalidatePath(`/coach/clients/${clientId}`);
  revalidatePath("/athlete/nutrition");
}

export async function deleteNutritionLogAction(id: number, clientId: number) {
  await requireClientAccess(clientId);
  await db.delete(nutritionLogs).where(eq(nutritionLogs.id, id));
  revalidatePath(`/coach/clients/${clientId}`);
  revalidatePath("/athlete/nutrition");
}

export async function setHabitLogAction(clientId: number, habitName: string, date: string, completed: boolean) {
  await requireClientAccess(clientId);
  const existing = await db
    .select()
    .from(habitLogs)
    .where(and(eq(habitLogs.clientId, clientId), eq(habitLogs.habitName, habitName), eq(habitLogs.date, date)))
    .limit(1);
  if (existing[0]) {
    await db.update(habitLogs).set({ completed }).where(eq(habitLogs.id, existing[0].id));
  } else {
    await db.insert(habitLogs).values({ clientId, habitName, date, completed });
  }
  revalidatePath(`/coach/clients/${clientId}`);
  revalidatePath("/athlete/habits");
  revalidatePath("/athlete");
}

export async function addBodyMetricAction(clientId: number, formData: FormData) {
  await requireClientAccess(clientId);
  await db.insert(bodyMetrics).values({
    clientId,
    date: str(formData.get("date")),
    weight: num(formData.get("weight")),
    bodyFatPct: num(formData.get("bodyFatPct")) != null ? (num(formData.get("bodyFatPct"))! / 100) : null,
    waist: num(formData.get("waist")),
    chest: num(formData.get("chest")),
    arms: num(formData.get("arms")),
    hips: num(formData.get("hips")),
    thighs: num(formData.get("thighs")),
    photoUrl: str(formData.get("photoUrl")),
    notes: str(formData.get("notes")),
  });
  revalidatePath(`/coach/clients/${clientId}`);
  revalidatePath("/athlete/metrics");
  revalidatePath("/athlete");
}

// ---------------- Community: Posts & Comments ----------------

export async function createPostAction(formData: FormData) {
  const session = await requireSession();
  const body = str(formData.get("body"));
  if (!body) throw new Error("Post can't be empty.");
  await db.insert(communityPosts).values({ authorUserId: session.userId, body });
  revalidatePath("/coach/community");
  revalidatePath("/athlete/community");
}

export async function deletePostAction(postId: number) {
  const session = await requireSession();
  const [post] = await db.select().from(communityPosts).where(eq(communityPosts.id, postId)).limit(1);
  if (!post) throw new Error("Post not found.");
  if (session.role !== "COACH" && post.authorUserId !== session.userId) {
    throw new Error("Not authorized to delete this post.");
  }
  await db.delete(communityPosts).where(eq(communityPosts.id, postId));
  revalidatePath("/coach/community");
  revalidatePath("/athlete/community");
}

export async function togglePinPostAction(postId: number, pinned: boolean) {
  await requireSession("COACH");
  await db.update(communityPosts).set({ pinned }).where(eq(communityPosts.id, postId));
  revalidatePath("/coach/community");
  revalidatePath("/athlete/community");
}

export async function createCommentAction(postId: number, formData: FormData) {
  const session = await requireSession();
  const body = str(formData.get("body"));
  if (!body) throw new Error("Comment can't be empty.");
  await db.insert(communityComments).values({ postId, authorUserId: session.userId, body });
  revalidatePath(`/coach/community/${postId}`);
  revalidatePath(`/athlete/community/${postId}`);
}

export async function deleteCommentAction(commentId: number, postId: number) {
  const session = await requireSession();
  const [comment] = await db.select().from(communityComments).where(eq(communityComments.id, commentId)).limit(1);
  if (!comment) throw new Error("Comment not found.");
  if (session.role !== "COACH" && comment.authorUserId !== session.userId) {
    throw new Error("Not authorized to delete this comment.");
  }
  await db.delete(communityComments).where(eq(communityComments.id, commentId));
  revalidatePath(`/coach/community/${postId}`);
  revalidatePath(`/athlete/community/${postId}`);
}

// ---------------- Community: Lessons ----------------

export async function createLessonAction(formData: FormData) {
  const session = await requireSession("COACH");
  const title = str(formData.get("title"));
  const videoUrl = str(formData.get("videoUrl"));
  if (!title || !videoUrl) throw new Error("Title and video URL are required.");
  await db.insert(lessons).values({
    title,
    description: str(formData.get("description")),
    videoUrl,
    category: str(formData.get("category")),
    createdByUserId: session.userId,
  });
  revalidatePath("/coach/community/lessons");
  revalidatePath("/athlete/community/lessons");
}

export async function deleteLessonAction(lessonId: number) {
  await requireSession("COACH");
  await db.delete(lessons).where(eq(lessons.id, lessonId));
  revalidatePath("/coach/community/lessons");
  revalidatePath("/athlete/community/lessons");
}

// ---------------- Community: Documents ----------------

export async function uploadDocumentAction(formData: FormData) {
  const session = await requireSession("COACH");
  const title = str(formData.get("title"));
  const file = formData.get("file");

  if (!title) throw new Error("Title is required.");
  if (!(file instanceof File) || file.size === 0) throw new Error("Choose a file to upload.");

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error(
      "File storage isn't set up yet. Enable Vercel Blob storage for this project, then try again."
    );
  }

  const { put } = await import("@vercel/blob");
  const blob = await put(file.name, file, { access: "public", addRandomSuffix: true });

  await db.insert(communityDocuments).values({
    title,
    description: str(formData.get("description")),
    category: str(formData.get("category")),
    fileUrl: blob.url,
    fileName: file.name,
    createdByUserId: session.userId,
  });

  revalidatePath("/coach/community/resources");
  revalidatePath("/athlete/community/resources");
}

export async function deleteDocumentAction(documentId: number) {
  await requireSession("COACH");
  const [doc] = await db.select().from(communityDocuments).where(eq(communityDocuments.id, documentId)).limit(1);
  if (doc && process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { del } = await import("@vercel/blob");
      await del(doc.fileUrl);
    } catch {
      // If the blob is already gone, don't block deleting the DB record.
    }
  }
  await db.delete(communityDocuments).where(eq(communityDocuments.id, documentId));
  revalidatePath("/coach/community/resources");
  revalidatePath("/athlete/community/resources");
}

// ---------------- Auth ----------------

export async function logoutAction() {
  const { SESSION_COOKIE } = await import("@/lib/auth");
  const { cookies } = await import("next/headers");
  const store = await cookies();
  store.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  redirect("/login");
}
