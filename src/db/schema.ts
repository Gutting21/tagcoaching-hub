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

// ---------- Workout Builder: Programs -> Days -> Exercises ----------
export const programs = pgTable("programs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").default(""),
  level: text("level").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const programDays = pgTable("program_days", {
  id: serial("id").primaryKey(),
  programId: integer("program_id").notNull().references(() => programs.id, { onDelete: "cascade" }),
  week: integer("week").notNull(),
  day: integer("day").notNull(),
  dayLabel: text("day_label").default(""),
});

export const programExercises = pgTable("program_exercises", {
  id: serial("id").primaryKey(),
  programDayId: integer("program_day_id").notNull().references(() => programDays.id, { onDelete: "cascade" }),
  order: integer("order").notNull(),
  exerciseId: integer("exercise_id").notNull().references(() => exercises.id),
  sets: integer("sets").notNull(),
  reps: text("reps").notNull(), // text to allow "AMRAP", "10/leg", etc.
  load: text("load").default(""), // e.g. "75% 1RM" or "45 lb"
  targetRpe: text("target_rpe").default(""),
  restSec: integer("rest_sec"),
  notes: text("notes").default(""),
});

// ---------- Program Assignments ----------
export const assignments = pgTable("assignments", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  programId: integer("program_id").notNull().references(() => programs.id),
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
  trainingLogs: many(trainingLogs),
  nutritionLogs: many(nutritionLogs),
  habitLogs: many(habitLogs),
  bodyMetrics: many(bodyMetrics),
}));

export const programsRelations = relations(programs, ({ many }) => ({
  days: many(programDays),
  assignments: many(assignments),
}));

export const programDaysRelations = relations(programDays, ({ one, many }) => ({
  program: one(programs, { fields: [programDays.programId], references: [programs.id] }),
  exercises: many(programExercises),
}));

export const programExercisesRelations = relations(programExercises, ({ one }) => ({
  day: one(programDays, { fields: [programExercises.programDayId], references: [programDays.id] }),
  exercise: one(exercises, { fields: [programExercises.exerciseId], references: [exercises.id] }),
}));

export const assignmentsRelations = relations(assignments, ({ one }) => ({
  client: one(clients, { fields: [assignments.clientId], references: [clients.id] }),
  program: one(programs, { fields: [assignments.programId], references: [programs.id] }),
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
