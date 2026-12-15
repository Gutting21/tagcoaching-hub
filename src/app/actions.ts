"use server";

import { db } from "@/db";
import {
  users,
  clients,
  exercises,
  programs,
  workouts,
  workoutBlocks,
  workoutExercises,
  assignments,
  clientGroups,
  clientGroupMembers,
  trainingLogs,
  nutritionLogs,
  habitLogs,
  bodyMetrics,
  communityPosts,
  communityComments,
  lessons,
  communityDocuments,
} from "@/db/schema";
import { eq, and, desc, asc } from "drizzle-orm";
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

export async function updateExerciseAction(exerciseId: number, formData: FormData) {
  await requireSession("COACH");
  await db
    .update(exercises)
    .set({
      name: str(formData.get("name")),
      category: str(formData.get("category")),
      muscleGroup: str(formData.get("muscleGroup")),
      equipment: str(formData.get("equipment")),
      measurementType: (str(formData.get("measurementType")) || "WEIGHT_REPS") as any,
      videoLink: str(formData.get("videoLink")),
      cues: str(formData.get("cues")),
    })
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

async function findOrCreateWorkout(programId: number, isoDate: string) {
  const [existing] = await db
    .select()
    .from(workouts)
    .where(and(eq(workouts.programId, programId), eq(workouts.date, isoDate)))
    .limit(1);
  if (existing) return existing;
  const [created] = await db.insert(workouts).values({ programId, date: isoDate }).returning();
  return created;
}

function exerciseFieldsFromForm(formData: FormData, orderFallback: number) {
  return {
    order: num(formData.get("order")) ?? orderFallback,
    exerciseId: num(formData.get("exerciseId"))!,
    sets: num(formData.get("sets")) ?? 1,
    reps: str(formData.get("reps")) || "-",
    load: str(formData.get("load")),
    targetRpe: str(formData.get("targetRpe")),
    restSec: num(formData.get("restSec")),
    notes: str(formData.get("notes")),
  };
}

// Creates a brand-new block in the day's workout (lazily creating the workout
// itself too, if needed) and adds its first exercise in one step — this is
// the normal "+ Add Exercise" entry point on an empty day. Giving the block a
// name is optional; leave it blank for a plain exercise with no superset.
export async function addWorkoutBlockAction(programId: number, isoDate: string, formData: FormData) {
  await requireSession("COACH");
  const workout = await findOrCreateWorkout(programId, isoDate);
  const existingBlocks = await db.select({ id: workoutBlocks.id }).from(workoutBlocks).where(eq(workoutBlocks.workoutId, workout.id));
  const [block] = await db
    .insert(workoutBlocks)
    .values({ workoutId: workout.id, order: existingBlocks.length + 1, name: str(formData.get("blockName")) })
    .returning();
  await db.insert(workoutExercises).values({ blockId: block.id, ...exerciseFieldsFromForm(formData, 1) });
  revalidatePath(`/coach/programs/${programId}/day`);
  revalidatePath(`/coach/programs/${programId}`);
}

// Adds another exercise into an EXISTING block — this is how a block becomes
// a superset (2+ exercises sharing a block are labeled A1/A2/... in the UI).
export async function addWorkoutExerciseAction(blockId: number, programId: number, formData: FormData) {
  await requireSession("COACH");
  const existingCount = await db.select({ id: workoutExercises.id }).from(workoutExercises).where(eq(workoutExercises.blockId, blockId));
  await db.insert(workoutExercises).values({ blockId, ...exerciseFieldsFromForm(formData, existingCount.length + 1) });
  revalidatePath(`/coach/programs/${programId}/day`);
  revalidatePath(`/coach/programs/${programId}`);
}

export async function deleteWorkoutExerciseAction(id: number, programId: number) {
  await requireSession("COACH");
  await db.delete(workoutExercises).where(eq(workoutExercises.id, id));
  revalidatePath(`/coach/programs/${programId}/day`);
  revalidatePath(`/coach/programs/${programId}`);
}

export async function renameWorkoutBlockAction(blockId: number, programId: number, formData: FormData) {
  await requireSession("COACH");
  await db.update(workoutBlocks).set({ name: str(formData.get("name")) }).where(eq(workoutBlocks.id, blockId));
  revalidatePath(`/coach/programs/${programId}/day`);
}

export async function deleteWorkoutBlockAction(blockId: number, programId: number) {
  await requireSession("COACH");
  await db.delete(workoutBlocks).where(eq(workoutBlocks.id, blockId));
  revalidatePath(`/coach/programs/${programId}/day`);
  revalidatePath(`/coach/programs/${programId}`);
}

export async function updateWorkoutTitleAction(programId: number, isoDate: string, formData: FormData) {
  await requireSession("COACH");
  const title = str(formData.get("title"));
  const workout = await findOrCreateWorkout(programId, isoDate);
  await db.update(workouts).set({ title }).where(eq(workouts.id, workout.id));
  revalidatePath(`/coach/programs/${programId}/day`);
  revalidatePath(`/coach/programs/${programId}`);
}

export async function deleteWorkoutAction(workoutId: number, programId: number) {
  await requireSession("COACH");
  await db.delete(workouts).where(eq(workouts.id, workoutId));
  revalidatePath(`/coach/programs/${programId}`);
}

export async function duplicateProgramAction(programId: number, formData: FormData) {
  await requireSession("COACH");
  const newStartDate = str(formData.get("newStartDate"));
  const [program] = await db.select().from(programs).where(eq(programs.id, programId)).limit(1);
  if (!program) throw new Error("Program not found.");
  const sourceWorkouts = await db.select().from(workouts).where(eq(workouts.programId, programId)).orderBy(asc(workouts.date));

  const [copy] = await db
    .insert(programs)
    .values({ name: `${program.name} (copy)`, description: program.description, level: program.level })
    .returning();

  if (sourceWorkouts.length > 0 && newStartDate) {
    const earliest = new Date(sourceWorkouts[0].date as string).getTime();
    const shiftMs = new Date(newStartDate).getTime() - earliest;
    for (const w of sourceWorkouts) {
      const shiftedDate = new Date(new Date(w.date as string).getTime() + shiftMs).toISOString().slice(0, 10);
      const [newWorkout] = await db
        .insert(workouts)
        .values({ programId: copy.id, date: shiftedDate, title: w.title })
        .returning();
      const sourceBlocks = await db.select().from(workoutBlocks).where(eq(workoutBlocks.workoutId, w.id)).orderBy(asc(workoutBlocks.order));
      for (const block of sourceBlocks) {
        const [newBlock] = await db
          .insert(workoutBlocks)
          .values({ workoutId: newWorkout.id, order: block.order, name: block.name })
          .returning();
        const items = await db.select().from(workoutExercises).where(eq(workoutExercises.blockId, block.id)).orderBy(asc(workoutExercises.order));
        for (const item of items) {
          await db.insert(workoutExercises).values({
            blockId: newBlock.id,
            order: item.order,
            exerciseId: item.exerciseId,
            sets: item.sets,
            reps: item.reps,
            load: item.load,
            targetRpe: item.targetRpe,
            restSec: item.restSec,
            notes: item.notes,
          });
        }
      }
    }
  }

  revalidatePath("/coach/programs");
  redirect(`/coach/programs/${copy.id}`);
}

// Moves a day's entire workout to a different date. If the target date
// already has a workout for this program, the dragged workout's blocks are
// appended to it (merged) and the now-empty source workout row is removed,
// since (programId, date) must stay unique.
export async function rescheduleWorkoutAction(workoutId: number, programId: number, targetDate: string) {
  await requireSession("COACH");
  const [target] = await db
    .select()
    .from(workouts)
    .where(and(eq(workouts.programId, programId), eq(workouts.date, targetDate)))
    .limit(1);

  if (!target) {
    await db.update(workouts).set({ date: targetDate }).where(eq(workouts.id, workoutId));
  } else if (target.id !== workoutId) {
    const existingBlocks = await db.select({ id: workoutBlocks.id }).from(workoutBlocks).where(eq(workoutBlocks.workoutId, target.id));
    const sourceBlocks = await db.select().from(workoutBlocks).where(eq(workoutBlocks.workoutId, workoutId)).orderBy(asc(workoutBlocks.order));
    let nextOrder = existingBlocks.length + 1;
    for (const b of sourceBlocks) {
      await db.update(workoutBlocks).set({ workoutId: target.id, order: nextOrder }).where(eq(workoutBlocks.id, b.id));
      nextOrder++;
    }
    await db.delete(workouts).where(eq(workouts.id, workoutId));
  }

  revalidatePath(`/coach/programs/${programId}`);
  revalidatePath(`/coach/programs/${programId}/day`);
}

// Drag an exercise from the Exercise Library straight onto a calendar day —
// creates the workout for that day if needed, and a brand-new block with
// sensible defaults (3x8), ready to fine-tune.
export async function quickAddExerciseAction(programId: number, isoDate: string, exerciseId: number) {
  await requireSession("COACH");
  const workout = await findOrCreateWorkout(programId, isoDate);
  const existingBlocks = await db.select({ id: workoutBlocks.id }).from(workoutBlocks).where(eq(workoutBlocks.workoutId, workout.id));
  const [block] = await db
    .insert(workoutBlocks)
    .values({ workoutId: workout.id, order: existingBlocks.length + 1, name: "" })
    .returning();
  await db.insert(workoutExercises).values({ blockId: block.id, order: 1, exerciseId, sets: 3, reps: "8", load: "", targetRpe: "", restSec: null, notes: "" });
  revalidatePath(`/coach/programs/${programId}`);
  revalidatePath(`/coach/programs/${programId}/day`);
}

// Drag an exercise from the Exercise Library directly onto an EXISTING
// block — pairs it in as part of that block/superset instead of starting a
// new one.
export async function quickAddExerciseToBlockAction(blockId: number, programId: number, exerciseId: number) {
  await requireSession("COACH");
  const existingCount = await db.select({ id: workoutExercises.id }).from(workoutExercises).where(eq(workoutExercises.blockId, blockId));
  await db.insert(workoutExercises).values({ blockId, order: existingCount.length + 1, exerciseId, sets: 3, reps: "8", load: "", targetRpe: "", restSec: null, notes: "" });
  revalidatePath(`/coach/programs/${programId}`);
  revalidatePath(`/coach/programs/${programId}/day`);
}

// Moves an already-placed exercise by drag-and-drop. Three cases in one:
// reordering within its own block (destination.blockId === its current
// block, with beforeExerciseId marking where it was dropped), regrouping
// into a different existing block on the same day (joins/creates a
// superset), or moving to a different day entirely (a fresh block is
// created there). Whichever block it lands in gets fully resequenced, and
// an emptied source block is cleaned up.
export async function moveWorkoutExerciseAction(
  exerciseId: number,
  programId: number,
  destination: { date: string } | { blockId: number; beforeExerciseId?: number }
) {
  await requireSession("COACH");
  const [source] = await db.select().from(workoutExercises).where(eq(workoutExercises.id, exerciseId)).limit(1);
  if (!source) return;
  const sourceBlockId = source.blockId;

  let targetBlockId: number;
  let beforeId: number | undefined;
  if ("date" in destination) {
    const workout = await findOrCreateWorkout(programId, destination.date);
    const existingBlocks = await db.select({ id: workoutBlocks.id }).from(workoutBlocks).where(eq(workoutBlocks.workoutId, workout.id));
    const [block] = await db
      .insert(workoutBlocks)
      .values({ workoutId: workout.id, order: existingBlocks.length + 1, name: "" })
      .returning();
    targetBlockId = block.id;
  } else {
    targetBlockId = destination.blockId;
    beforeId = destination.beforeExerciseId;
  }

  const targetItems = (
    await db
      .select({ id: workoutExercises.id })
      .from(workoutExercises)
      .where(eq(workoutExercises.blockId, targetBlockId))
      .orderBy(asc(workoutExercises.order))
  ).filter((r) => r.id !== exerciseId);

  let insertAt = targetItems.length;
  if (beforeId != null) {
    const idx = targetItems.findIndex((r) => r.id === beforeId);
    if (idx !== -1) insertAt = idx;
  }
  targetItems.splice(insertAt, 0, { id: exerciseId });

  await db.update(workoutExercises).set({ blockId: targetBlockId }).where(eq(workoutExercises.id, exerciseId));
  for (let i = 0; i < targetItems.length; i++) {
    await db.update(workoutExercises).set({ order: i + 1 }).where(eq(workoutExercises.id, targetItems[i].id));
  }

  if (sourceBlockId !== targetBlockId) {
    const remaining = await db
      .select({ id: workoutExercises.id })
      .from(workoutExercises)
      .where(eq(workoutExercises.blockId, sourceBlockId))
      .orderBy(asc(workoutExercises.order));
    if (remaining.length === 0) {
      await db.delete(workoutBlocks).where(eq(workoutBlocks.id, sourceBlockId));
    } else {
      for (let i = 0; i < remaining.length; i++) {
        await db.update(workoutExercises).set({ order: i + 1 }).where(eq(workoutExercises.id, remaining[i].id));
      }
    }
  }

  revalidatePath(`/coach/programs/${programId}`);
  revalidatePath(`/coach/programs/${programId}/day`);
}

// ---------------- Coach: Program Assignments ----------------

export async function createPersonalProgramAction(clientId: number, formData: FormData) {
  const session = await requireSession("COACH");
  const { client } = await requireClientAccess(clientId);
  if (client.coachId !== session.userId) throw new Error("Not authorized.");
  const name = str(formData.get("name")) || "New Program";
  const today = new Date().toISOString().slice(0, 10);

  const [program] = await db.insert(programs).values({ name, description: "", level: "" }).returning();

  await db
    .update(assignments)
    .set({ status: "COMPLETED", endDate: today })
    .where(and(eq(assignments.clientId, clientId), eq(assignments.status, "ACTIVE")));

  await db.insert(assignments).values({ clientId, programId: program.id, startDate: today, status: "ACTIVE" });

  revalidatePath(`/coach/clients/${clientId}`);
  redirect(`/coach/clients/${clientId}/calendar`);
}

export async function assignProgramAction(formData: FormData) {
  const session = await requireSession("COACH");
  const clientId = num(formData.get("clientId"))!;
  const programId = num(formData.get("programId"))!;
  const { client } = await requireClientAccess(clientId);
  if (client.coachId !== session.userId) throw new Error("Not authorized.");
  const today = new Date().toISOString().slice(0, 10);

  // auto-complete any currently active assignment for this client
  await db
    .update(assignments)
    .set({ status: "COMPLETED", endDate: today })
    .where(and(eq(assignments.clientId, clientId), eq(assignments.status, "ACTIVE")));

  await db.insert(assignments).values({ clientId, programId, startDate: today, status: "ACTIVE" });
  revalidatePath(`/coach/clients/${clientId}`);
  revalidatePath(`/coach/clients/${clientId}/calendar`);
}

export async function assignProgramToGroupAction(formData: FormData) {
  const session = await requireSession("COACH");
  const programId = num(formData.get("programId"))!;
  const groupId = num(formData.get("groupId"))!;
  const [group] = await db.select().from(clientGroups).where(eq(clientGroups.id, groupId)).limit(1);
  if (!group || group.coachId !== session.userId) throw new Error("Not authorized.");
  const today = new Date().toISOString().slice(0, 10);

  const members = await db
    .select({ clientId: clientGroupMembers.clientId })
    .from(clientGroupMembers)
    .where(eq(clientGroupMembers.groupId, groupId));

  for (const m of members) {
    const [client] = await db.select().from(clients).where(eq(clients.id, m.clientId)).limit(1);
    if (!client || client.coachId !== session.userId) continue;
    await db
      .update(assignments)
      .set({ status: "COMPLETED", endDate: today })
      .where(and(eq(assignments.clientId, m.clientId), eq(assignments.status, "ACTIVE")));
    await db.insert(assignments).values({ clientId: m.clientId, programId, groupId, startDate: today, status: "ACTIVE" });
  }
  revalidatePath(`/coach/groups/${groupId}`);
  revalidatePath("/coach/clients");
}

export async function updateAssignmentStatusAction(id: number, clientId: number, status: "ACTIVE" | "COMPLETED" | "PAUSED") {
  await requireClientAccess(clientId);
  await db.update(assignments).set({ status }).where(eq(assignments.id, id));
  revalidatePath(`/coach/clients/${clientId}`);
  revalidatePath("/athlete");
}

// ---------------- Coach: Client Groups ----------------

export async function createGroupAction(formData: FormData) {
  const session = await requireSession("COACH");
  const name = str(formData.get("name"));
  if (!name) return;
  const [group] = await db.insert(clientGroups).values({ coachId: session.userId, name }).returning();
  revalidatePath("/coach/groups");
  redirect(`/coach/groups/${group.id}`);
}

export async function deleteGroupAction(groupId: number) {
  const session = await requireSession("COACH");
  const [group] = await db.select().from(clientGroups).where(eq(clientGroups.id, groupId)).limit(1);
  if (!group || group.coachId !== session.userId) throw new Error("Not authorized.");
  await db.delete(clientGroups).where(eq(clientGroups.id, groupId));
  revalidatePath("/coach/groups");
  redirect("/coach/groups");
}

export async function addClientToGroupAction(groupId: number, formData: FormData) {
  const session = await requireSession("COACH");
  const clientId = num(formData.get("clientId"))!;
  const [group] = await db.select().from(clientGroups).where(eq(clientGroups.id, groupId)).limit(1);
  if (!group || group.coachId !== session.userId) throw new Error("Not authorized.");
  await requireClientAccess(clientId);
  await db
    .insert(clientGroupMembers)
    .values({ groupId, clientId })
    .onConflictDoNothing({ target: [clientGroupMembers.groupId, clientGroupMembers.clientId] });
  revalidatePath(`/coach/groups/${groupId}`);
}

export async function removeClientFromGroupAction(groupId: number, clientId: number) {
  const session = await requireSession("COACH");
  const [group] = await db.select().from(clientGroups).where(eq(clientGroups.id, groupId)).limit(1);
  if (!group || group.coachId !== session.userId) throw new Error("Not authorized.");
  await db
    .delete(clientGroupMembers)
    .where(and(eq(clientGroupMembers.groupId, groupId), eq(clientGroupMembers.clientId, clientId)));
  revalidatePath(`/coach/groups/${groupId}`);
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
    durationSec: num(formData.get("durationSec")),
    distance: num(formData.get("distance")),
    distanceUnit: str(formData.get("distanceUnit")),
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
