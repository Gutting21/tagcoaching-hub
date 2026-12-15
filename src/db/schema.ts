import {
  pgTable,
  serial,
  text,
  integer,
  real,
  boolean,
  date,
  timestamp,
  pgEnum,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ---------- Enums ----------
export const roleEnum = pgEnum("role", ["COACH", "ATHLETE"]);
export const clientStatusEnum = pgEnum("client_status", ["ACTIVE", "ON_HOLD", "INACTIVE"]);
export const measurementTypeEnum = pgEnum("measurement_type", [
  "WEIGHT_REPS",
  "REPS_ONLY",
  "TIME",
  "DISTANCE",
]);
export const assignmentStatusEnum = pgEnum("assignment_status", ["ACTIVE", "COMPLETED", "PAUSED"]);
export const mealEnum = pgEnum("meal", ["Breakfast", "Lunch", "Dinner", "Snack"]);

// ---------- Users (both coaches and athletes log in here) ----------
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: roleEnum("role").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ---------- Password reset tokens ----------
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ---------- Clients (one per athlete user) ----------
export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  coachId: integer("coach_id").notNull().references(() => users.id),
  goal: text("goal").default(""),
  status: clientStatusEnum("status").default("ACTIVE").notNull(),
  dob: date("dob"),
  startDate: date("start_date"),
  emergencyContactName: text("emergency_contact_name").default(""),
  emergencyContactPhone: text("emergency_contact_phone").default(""),
  medicalNotes: text("medical_notes").default(""),
  coachNotes: text("coach_notes").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ---------- Exercise Library ----------
export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").default(""),
  muscleGroup: text("muscle_group").default(""),
  equipment: text("equipment").default(""),
  measurementType: measurementTypeEnum("measurement_type").default("WEIGHT_REPS").notNull(),
  videoLink: text("video_link").default(""),
  cues: text("cues").default(""),
});

// ---------- Client Groups (named tags for mass-assigning programs to a team/cohort) ----------
export const clientGroups = pgTable("client_groups", {
  id: serial("id").primaryKey(),
  coachId: integer("coach_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const clientGroupMembers = pgTable(
  "client_group_members",
  {
    id: serial("id").primaryKey(),
    groupId: integer("group_id").notNull().references(() => clientGroups.id, { onDelete: "cascade" }),
    clientId: integer("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  },
  (t) => ({
    uniqGroupClient: uniqueIndex("client_group_members_group_client_idx").on(t.groupId, t.clientId),
  })
);

// ---------- Workout Builder: Programs -> Workouts (real calendar dates) -> Exercises ----------
export const programs = pgTable("programs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").default(""),
  level: text("level").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const workouts = pgTable(
  "workouts",
  {
    id: serial("id").primaryKey(),
    programId: integer("program_id").notNull().references(() => programs.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    title: text("title").default(""), // optional label, e.g. "Lower A"
  },
  (t) => ({
    uniqProgramDate: uniqueIndex("workouts_program_date_idx").on(t.programId, t.date),
  })
);

// A block groups one or more exercises within a workout under an optional
// name (e.g. "Warm-up", "Main Lift", "Finisher"). A block with 2+ exercises
// is a superset/circuit, labeled A1/A2/... in the UI by its position.
export const workoutBlocks = pgTable("workout_blocks", {
  id: serial("id").primaryKey(),
  workoutId: integer("workout_id").notNull().references(() => workouts.id, { onDelete: "cascade" }),
  order: integer("order").notNull(),
  name: text("name").default(""),
});

export const workoutExercises = pgTable("workout_exercises", {
  id: serial("id").primaryKey(),
  blockId: integer("block_id").notNull().references(() => workoutBlocks.id, { onDelete: "cascade" }),
  order: integer("order").notNull(), // position within the block -> drives the A1/A2 labeling
  exerciseId: integer("exercise_id").notNull().references(() => exercises.id),
  sets: integer("sets").notNull(),
  reps: text("reps").notNull(), // text to allow "AMRAP", "10/leg", etc.
  load: text("load").default(""), // e.g. "75% 1RM" or "45 lb"
  targetRpe: text("target_rpe").default(""),
  restSec: integer("rest_sec"),
  notes: text("notes").default(""),
});

// ---------- Program Assignments (to a client, optionally via a group) ----------
export const assignments = pgTable("assignments", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  programId: integer("program_id").notNull().references(() => programs.id),
  groupId: integer("group_id").references(() => clientGroups.id, { onDelete: "set null" }),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  status: assignmentStatusEnum("status").default("ACTIVE").notNull(),
});

// ---------- Training Log (exercise history) ----------
export const trainingLogs = pgTable("training_logs", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  exerciseId: integer("exercise_id").notNull().references(() => exercises.id),
  date: date("date").notNull(),
  setNumber: integer("set_number").notNull(),
  weight: real("weight"),
  reps: integer("reps"),
  // Set for a TIME-measured exercise (e.g. a plank or a sprint hold).
  durationSec: integer("duration_sec"),
  // Set for a DISTANCE-measured exercise (e.g. a sprint or a row), paired
  // with a free-text unit ("m", "yd", "mi", "km") since coaches use mixed units.
  distance: real("distance"),
  distanceUnit: text("distance_unit").default(""),
  rpe: real("rpe"),
  notes: text("notes").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ---------- Nutrition Log ----------
export const nutritionLogs = pgTable("nutrition_logs", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  meal: mealEnum("meal").notNull(),
  description: text("description").default(""),
  calories: integer("calories").default(0),
  protein: integer("protein").default(0),
  carbs: integer("carbs").default(0),
  fat: integer("fat").default(0),
  water: integer("water").default(0),
  notes: text("notes").default(""),
});

// ---------- Habit Tracker (daily entries) ----------
export const habitLogs = pgTable("habit_logs", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  habitName: text("habit_name").notNull(),
  date: date("date").notNull(),
  completed: boolean("completed").default(false).notNull(),
}, (t) => ({
  uniqClientHabitDate: uniqueIndex("uniq_client_habit_date").on(t.clientId, t.habitName, t.date),
}));

// ---------- Body Metrics / Check-ins ----------
export const bodyMetrics = pgTable("body_metrics", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  weight: real("weight"),
  bodyFatPct: real("body_fat_pct"),
  waist: real("waist"),
  chest: real("chest"),
  arms: real("arms"),
  hips: real("hips"),
  thighs: real("thighs"),
  photoUrl: text("photo_url").default(""),
  notes: text("notes").default(""),
});

// ---------- Community: discussion posts ----------
export const communityPosts = pgTable("community_posts", {
  id: serial("id").primaryKey(),
  authorUserId: integer("author_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  pinned: boolean("pinned").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const communityComments = pgTable("community_comments", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").notNull().references(() => communityPosts.id, { onDelete: "cascade" }),
  authorUserId: integer("author_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ---------- Community: on-demand lessons (embedded video links) ----------
export const lessons = pgTable("lessons", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").default(""),
  videoUrl: text("video_url").notNull(),
  category: text("category").default(""),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdByUserId: integer("created_by_user_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ---------- Community: downloadable documents ----------
export const communityDocuments = pgTable("community_documents", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").default(""),
  fileUrl: text("file_url").notNull(),
  fileName: text("file_name").notNull(),
  category: text("category").default(""),
  createdByUserId: integer("created_by_user_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ---------- Relations (for query convenience) ----------
export const usersRelations = relations(users, ({ one }) => ({
  client: one(clients, { fields: [users.id], references: [clients.userId] }),
}));

export const clientsRelations = relations(clients, ({ one, many }) => ({
  user: one(users, { fields: [clients.userId], references: [users.id] }),
  coach: one(users, { fields: [clients.coachId], references: [users.id] }),
  assignments: many(assignments),
  groupMemberships: many(clientGroupMembers),
  trainingLogs: many(trainingLogs),
  nutritionLogs: many(nutritionLogs),
  habitLogs: many(habitLogs),
  bodyMetrics: many(bodyMetrics),
}));

export const clientGroupsRelations = relations(clientGroups, ({ one, many }) => ({
  coach: one(users, { fields: [clientGroups.coachId], references: [users.id] }),
  members: many(clientGroupMembers),
  assignments: many(assignments),
}));

export const clientGroupMembersRelations = relations(clientGroupMembers, ({ one }) => ({
  group: one(clientGroups, { fields: [clientGroupMembers.groupId], references: [clientGroups.id] }),
  client: one(clients, { fields: [clientGroupMembers.clientId], references: [clients.id] }),
}));

export const programsRelations = relations(programs, ({ many }) => ({
  workouts: many(workouts),
  assignments: many(assignments),
}));

export const workoutsRelations = relations(workouts, ({ one, many }) => ({
  program: one(programs, { fields: [workouts.programId], references: [programs.id] }),
  blocks: many(workoutBlocks),
}));

export const workoutBlocksRelations = relations(workoutBlocks, ({ one, many }) => ({
  workout: one(workouts, { fields: [workoutBlocks.workoutId], references: [workouts.id] }),
  exercises: many(workoutExercises),
}));

export const workoutExercisesRelations = relations(workoutExercises, ({ one }) => ({
  block: one(workoutBlocks, { fields: [workoutExercises.blockId], references: [workoutBlocks.id] }),
  exercise: one(exercises, { fields: [workoutExercises.exerciseId], references: [exercises.id] }),
}));

export const assignmentsRelations = relations(assignments, ({ one }) => ({
  client: one(clients, { fields: [assignments.clientId], references: [clients.id] }),
  program: one(programs, { fields: [assignments.programId], references: [programs.id] }),
  group: one(clientGroups, { fields: [assignments.groupId], references: [clientGroups.id] }),
}));

export const trainingLogsRelations = relations(trainingLogs, ({ one }) => ({
  client: one(clients, { fields: [trainingLogs.clientId], references: [clients.id] }),
  exercise: one(exercises, { fields: [trainingLogs.exerciseId], references: [exercises.id] }),
}));

export const communityPostsRelations = relations(communityPosts, ({ one, many }) => ({
  author: one(users, { fields: [communityPosts.authorUserId], references: [users.id] }),
  comments: many(communityComments),
}));

export const communityCommentsRelations = relations(communityComments, ({ one }) => ({
  post: one(communityPosts, { fields: [communityComments.postId], references: [communityPosts.id] }),
  author: one(users, { fields: [communityComments.authorUserId], references: [users.id] }),
}));
