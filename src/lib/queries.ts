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
import { eq, and, desc, asc, ilike, or, inArray } from "drizzle-orm";
import { estimate1RM, MAIN_LIFTS } from "./calc";

// ---------------- Clients ----------------

export async function getClientsForCoach(
  coachId: number,
  opts: { search?: string; status?: string } = {}
) {
  const rows = await db
    .select({
      clientId: clients.id,
      userId: clients.userId,
      name: users.name,
      email: users.email,
      goal: clients.goal,
      status: clients.status,
      startDate: clients.startDate,
    })
    .from(clients)
    .innerJoin(users, eq(clients.userId, users.id))
    .where(eq(clients.coachId, coachId))
    .orderBy(asc(users.name));

  let filtered = rows;
  if (opts.status) {
    filtered = filtered.filter((r) => r.status === opts.status);
  }
  if (opts.search) {
    const q = opts.search.toLowerCase();
    filtered = filtered.filter(
      (r) => r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q) || (r.goal ?? "").toLowerCase().includes(q)
    );
  }

  // attach current active program name
  const results = [];
  for (const r of filtered) {
    const active = await db
      .select({ programName: programs.name })
      .from(assignments)
      .innerJoin(programs, eq(assignments.programId, programs.id))
      .where(and(eq(assignments.clientId, r.clientId), eq(assignments.status, "ACTIVE")))
      .limit(1);
    results.push({ ...r, currentProgram: active[0]?.programName ?? null });
  }
  return results;
}

export async function getClientDetail(clientId: number) {
  const [row] = await db
    .select({
      clientId: clients.id,
      userId: clients.userId,
      coachId: clients.coachId,
      name: users.name,
      email: users.email,
      goal: clients.goal,
      status: clients.status,
      dob: clients.dob,
      startDate: clients.startDate,
      emergencyContactName: clients.emergencyContactName,
      emergencyContactPhone: clients.emergencyContactPhone,
      medicalNotes: clients.medicalNotes,
      coachNotes: clients.coachNotes,
    })
    .from(clients)
    .innerJoin(users, eq(clients.userId, users.id))
    .where(eq(clients.id, clientId))
    .limit(1);
  return row ?? null;
}

export async function getClientByUserId(userId: number) {
  const [row] = await db.select().from(clients).where(eq(clients.userId, userId)).limit(1);
  return row ?? null;
}

// ---------------- Exercises ----------------

export async function getExercises() {
  return db.select().from(exercises).orderBy(asc(exercises.name));
}

export async function getExerciseMap() {
  const all = await getExercises();
  return new Map(all.map((e) => [e.id, e]));
}

// ---------------- Programs / Workout Builder ----------------

export async function getPrograms() {
  return db.select().from(programs).orderBy(asc(programs.name));
}

async function getBlocksForWorkouts(workoutIds: number[]) {
  if (workoutIds.length === 0) return [];
  const blockRows = await db
    .select()
    .from(workoutBlocks)
    .where(inArray(workoutBlocks.workoutId, workoutIds))
    .orderBy(asc(workoutBlocks.order));
  const blockIds = blockRows.map((b) => b.id);
  const exList = blockIds.length
    ? await db
        .select({
          id: workoutExercises.id,
          blockId: workoutExercises.blockId,
          order: workoutExercises.order,
          sets: workoutExercises.sets,
          reps: workoutExercises.reps,
          load: workoutExercises.load,
          targetRpe: workoutExercises.targetRpe,
          restSec: workoutExercises.restSec,
          notes: workoutExercises.notes,
          exerciseId: workoutExercises.exerciseId,
          exerciseName: exercises.name,
          measurementType: exercises.measurementType,
        })
        .from(workoutExercises)
        .innerJoin(exercises, eq(workoutExercises.exerciseId, exercises.id))
        .where(inArray(workoutExercises.blockId, blockIds))
        .orderBy(asc(workoutExercises.order))
    : [];

  return blockRows.map((b) => ({ ...b, exercises: exList.filter((e) => e.blockId === b.id) }));
}

export async function getProgramWithWorkouts(programId: number) {
  const [program] = await db.select().from(programs).where(eq(programs.id, programId)).limit(1);
  if (!program) return null;
  const workoutRows = await db
    .select()
    .from(workouts)
    .where(eq(workouts.programId, programId))
    .orderBy(asc(workouts.date));
  const workoutIds = workoutRows.map((w) => w.id);
  const allBlocks = await getBlocksForWorkouts(workoutIds);

  const workoutsWithBlocks = workoutRows.map((w) => ({
    ...w,
    blocks: allBlocks.filter((b) => b.workoutId === w.id),
  }));

  return { program, workouts: workoutsWithBlocks };
}

export async function getWorkoutForDate(programId: number, isoDate: string) {
  const [workout] = await db
    .select()
    .from(workouts)
    .where(and(eq(workouts.programId, programId), eq(workouts.date, isoDate)))
    .limit(1);
  if (!workout) return null;
  const blocks = await getBlocksForWorkouts([workout.id]);
  return { ...workout, blocks };
}

// ---------------- Client Groups ----------------

export async function getGroupsForCoach(coachId: number) {
  const groups = await db
    .select()
    .from(clientGroups)
    .where(eq(clientGroups.coachId, coachId))
    .orderBy(asc(clientGroups.name));
  const counts = await db
    .select({ groupId: clientGroupMembers.groupId, clientId: clientGroupMembers.clientId })
    .from(clientGroupMembers);
  const countMap = new Map<number, number>();
  for (const c of counts) countMap.set(c.groupId, (countMap.get(c.groupId) ?? 0) + 1);
  return groups.map((g) => ({ ...g, memberCount: countMap.get(g.id) ?? 0 }));
}

export async function getGroupWithMembers(groupId: number) {
  const [group] = await db.select().from(clientGroups).where(eq(clientGroups.id, groupId)).limit(1);
  if (!group) return null;
  const members = await db
    .select({
      clientId: clients.id,
      name: users.name,
      email: users.email,
    })
    .from(clientGroupMembers)
    .innerJoin(clients, eq(clientGroupMembers.clientId, clients.id))
    .innerJoin(users, eq(clients.userId, users.id))
    .where(eq(clientGroupMembers.groupId, groupId))
    .orderBy(asc(users.name));
  return { group, members };
}

export async function getGroupsForClient(clientId: number) {
  return db
    .select({ id: clientGroups.id, name: clientGroups.name })
    .from(clientGroupMembers)
    .innerJoin(clientGroups, eq(clientGroupMembers.groupId, clientGroups.id))
    .where(eq(clientGroupMembers.clientId, clientId))
    .orderBy(asc(clientGroups.name));
}

// ---------------- Assignments ----------------

export async function getAssignmentsForClient(clientId: number) {
  return db
    .select({
      id: assignments.id,
      programId: assignments.programId,
      programName: programs.name,
      groupId: assignments.groupId,
      groupName: clientGroups.name,
      startDate: assignments.startDate,
      endDate: assignments.endDate,
      status: assignments.status,
    })
    .from(assignments)
    .innerJoin(programs, eq(assignments.programId, programs.id))
    .leftJoin(clientGroups, eq(assignments.groupId, clientGroups.id))
    .where(eq(assignments.clientId, clientId))
    .orderBy(desc(assignments.startDate));
}

export async function getActiveAssignments(clientId: number) {
  return db
    .select({
      id: assignments.id,
      programId: assignments.programId,
      programName: programs.name,
      startDate: assignments.startDate,
    })
    .from(assignments)
    .innerJoin(programs, eq(assignments.programId, programs.id))
    .where(and(eq(assignments.clientId, clientId), eq(assignments.status, "ACTIVE")));
}

export async function getActiveAssignment(clientId: number) {
  const rows = await getActiveAssignments(clientId);
  return rows[0] ?? null;
}

export async function getTodayWorkoutsForClient(clientId: number, isoDate: string) {
  const active = await getActiveAssignments(clientId);
  const results = [];
  for (const a of active) {
    const workout = await getWorkoutForDate(a.programId, isoDate);
    if (workout) results.push({ programName: a.programName, ...workout });
  }
  return results;
}

// ---------------- Training Log ----------------

export async function getTrainingLogs(clientId: number) {
  return db
    .select({
      id: trainingLogs.id,
      date: trainingLogs.date,
      exerciseId: trainingLogs.exerciseId,
      exerciseName: exercises.name,
      setNumber: trainingLogs.setNumber,
      weight: trainingLogs.weight,
      reps: trainingLogs.reps,
      durationSec: trainingLogs.durationSec,
      distance: trainingLogs.distance,
      distanceUnit: trainingLogs.distanceUnit,
      rpe: trainingLogs.rpe,
      notes: trainingLogs.notes,
      measurementType: exercises.measurementType,
    })
    .from(trainingLogs)
    .innerJoin(exercises, eq(trainingLogs.exerciseId, exercises.id))
    .where(eq(trainingLogs.clientId, clientId))
    .orderBy(desc(trainingLogs.date), asc(trainingLogs.setNumber));
}

export async function getPersonalRecords(clientId: number) {
  const logs = await getTrainingLogs(clientId);
  const records: Record<string, { weight: number; reps: number; date: string; est1RM: number } | null> = {};
  for (const lift of MAIN_LIFTS) {
    const liftLogs = logs.filter((l) => l.exerciseName === lift && l.weight != null);
    if (liftLogs.length === 0) {
      records[lift] = null;
      continue;
    }
    const best = liftLogs.reduce((a, b) => ((b.weight ?? 0) > (a.weight ?? 0) ? b : a));
    records[lift] = {
      weight: best.weight ?? 0,
      reps: best.reps ?? 0,
      date: String(best.date),
      est1RM: estimate1RM(best.weight, best.reps) ?? 0,
    };
  }
  return records;
}

// ---------------- Nutrition ----------------

export async function getNutritionLogs(clientId: number) {
  return db
    .select()
    .from(nutritionLogs)
    .where(eq(nutritionLogs.clientId, clientId))
    .orderBy(desc(nutritionLogs.date));
}

export function dailyTotals(logs: Awaited<ReturnType<typeof getNutritionLogs>>) {
  const byDate = new Map<string, { calories: number; protein: number; carbs: number; fat: number; water: number }>();
  for (const l of logs) {
    const key = String(l.date);
    const acc = byDate.get(key) ?? { calories: 0, protein: 0, carbs: 0, fat: 0, water: 0 };
    acc.calories += l.calories ?? 0;
    acc.protein += l.protein ?? 0;
    acc.carbs += l.carbs ?? 0;
    acc.fat += l.fat ?? 0;
    acc.water += l.water ?? 0;
    byDate.set(key, acc);
  }
  return Array.from(byDate.entries())
    .map(([date, totals]) => ({ date, ...totals }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

// ---------------- Habits ----------------

export const DEFAULT_HABITS = ["Sleep 7+ hrs", "Protein Goal Met", "10k Steps", "No Alcohol", "Mobility/Stretch"];

export async function getHabitLogs(clientId: number) {
  return db
    .select()
    .from(habitLogs)
    .where(eq(habitLogs.clientId, clientId))
    .orderBy(desc(habitLogs.date));
}

export function habitWeeklyPct(logs: Awaited<ReturnType<typeof getHabitLogs>>) {
  if (logs.length === 0) return 0;
  const completed = logs.filter((l) => l.completed).length;
  return completed / logs.length;
}

// ---------------- Body Metrics ----------------

export async function getBodyMetrics(clientId: number) {
  return db
    .select()
    .from(bodyMetrics)
    .where(eq(bodyMetrics.clientId, clientId))
    .orderBy(desc(bodyMetrics.date));
}

// ---------------- Leaderboards (across all of a coach's clients) ----------------

export async function getAllActiveClientsForCoach(coachId: number) {
  return db
    .select({
      clientId: clients.id,
      name: users.name,
    })
    .from(clients)
    .innerJoin(users, eq(clients.userId, users.id))
    .where(and(eq(clients.coachId, coachId), eq(clients.status, "ACTIVE")));
}

export async function leaderboardTopLift(coachId: number, exerciseName: string) {
  const clientList = await getAllActiveClientsForCoach(coachId);
  const board: { clientId: number; name: string; weight: number; reps: number; date: string }[] = [];
  for (const c of clientList) {
    const logs = await getTrainingLogs(c.clientId);
    const liftLogs = logs.filter((l) => l.exerciseName === exerciseName && l.weight != null);
    if (liftLogs.length === 0) continue;
    const best = liftLogs.reduce((a, b) => ((b.weight ?? 0) > (a.weight ?? 0) ? b : a));
    board.push({ clientId: c.clientId, name: c.name, weight: best.weight ?? 0, reps: best.reps ?? 0, date: String(best.date) });
  }
  return board.sort((a, b) => b.weight - a.weight);
}

export async function leaderboardConsistency(coachId: number) {
  const clientList = await getAllActiveClientsForCoach(coachId);
  const board: { clientId: number; name: string; totalSets: number }[] = [];
  for (const c of clientList) {
    const logs = await getTrainingLogs(c.clientId);
    board.push({ clientId: c.clientId, name: c.name, totalSets: logs.length });
  }
  return board.sort((a, b) => b.totalSets - a.totalSets);
}

export async function leaderboardHabits(coachId: number) {
  const clientList = await getAllActiveClientsForCoach(coachId);
  const board: { clientId: number; name: string; pct: number }[] = [];
  for (const c of clientList) {
    const logs = await getHabitLogs(c.clientId);
    board.push({ clientId: c.clientId, name: c.name, pct: habitWeeklyPct(logs) });
  }
  return board.sort((a, b) => b.pct - a.pct);
}

export async function leaderboardBodyComp(coachId: number) {
  const clientList = await getAllActiveClientsForCoach(coachId);
  const board: { clientId: number; name: string; change: number | null }[] = [];
  for (const c of clientList) {
    const metrics = await getBodyMetrics(c.clientId);
    if (metrics.length === 0) {
      board.push({ clientId: c.clientId, name: c.name, change: null });
      continue;
    }
    const sorted = [...metrics].sort((a, b) => (String(a.date) < String(b.date) ? -1 : 1));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const change = last.weight != null && first.weight != null ? Math.round((last.weight - first.weight) * 10) / 10 : null;
    board.push({ clientId: c.clientId, name: c.name, change });
  }
  return board.sort((a, b) => (a.change ?? Infinity) - (b.change ?? Infinity));
}

// ---------------- Community ----------------

export async function getCommunityPosts() {
  const rows = await db
    .select({
      id: communityPosts.id,
      body: communityPosts.body,
      pinned: communityPosts.pinned,
      createdAt: communityPosts.createdAt,
      authorUserId: communityPosts.authorUserId,
      authorName: users.name,
      authorRole: users.role,
    })
    .from(communityPosts)
    .innerJoin(users, eq(communityPosts.authorUserId, users.id))
    .orderBy(desc(communityPosts.pinned), desc(communityPosts.createdAt));

  const counts = await db
    .select({ postId: communityComments.postId, count: communityComments.id })
    .from(communityComments);
  const countMap = new Map<number, number>();
  for (const c of counts) countMap.set(c.postId, (countMap.get(c.postId) ?? 0) + 1);

  return rows.map((r) => ({ ...r, commentCount: countMap.get(r.id) ?? 0 }));
}

export async function getPostWithComments(postId: number) {
  const [post] = await db
    .select({
      id: communityPosts.id,
      body: communityPosts.body,
      pinned: communityPosts.pinned,
      createdAt: communityPosts.createdAt,
      authorUserId: communityPosts.authorUserId,
      authorName: users.name,
      authorRole: users.role,
    })
    .from(communityPosts)
    .innerJoin(users, eq(communityPosts.authorUserId, users.id))
    .where(eq(communityPosts.id, postId))
    .limit(1);
  if (!post) return null;

  const comments = await db
    .select({
      id: communityComments.id,
      body: communityComments.body,
      createdAt: communityComments.createdAt,
      authorUserId: communityComments.authorUserId,
      authorName: users.name,
      authorRole: users.role,
    })
    .from(communityComments)
    .innerJoin(users, eq(communityComments.authorUserId, users.id))
    .where(eq(communityComments.postId, postId))
    .orderBy(asc(communityComments.createdAt));

  return { post, comments };
}

export async function getLessons() {
  return db.select().from(lessons).orderBy(asc(lessons.sortOrder), desc(lessons.createdAt));
}

export async function getCommunityDocuments() {
  return db.select().from(communityDocuments).orderBy(desc(communityDocuments.createdAt));
}
