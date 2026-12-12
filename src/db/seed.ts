import { db } from "./index";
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
} from "./schema";
import { hashPassword } from "../lib/auth";

function d(dateStr: string) {
  return dateStr; // date columns accept 'YYYY-MM-DD' strings
}

async function main() {
  console.log("Seeding database...");

  // ---------------- Users: coach + athletes ----------------
  const coachPasswordHash = await hashPassword("coach123");
  const athletePasswordHash = await hashPassword("athlete123");

  const [coach] = await db
    .insert(users)
    .values({ email: "coach@example.com", passwordHash: coachPasswordHash, name: "Trevor (Coach)", role: "COACH" })
    .returning();

  const athleteSeed = [
    { email: "sarah@example.com", name: "Sarah Johnson" },
    { email: "mike@example.com", name: "Mike Chen" },
    { email: "alex@example.com", name: "Alex Rivera" },
    { email: "priya@example.com", name: "Priya Patel" },
  ];

  const athleteUsers = [];
  for (const a of athleteSeed) {
    const [u] = await db
      .insert(users)
      .values({ email: a.email, passwordHash: athletePasswordHash, name: a.name, role: "ATHLETE" })
      .returning();
    athleteUsers.push(u);
  }
  const [sarahUser, mikeUser, alexUser, priyaUser] = athleteUsers;

  // ---------------- Clients ----------------
  const clientSeed = [
    {
      user: sarahUser,
      goal: "Fat loss + general strength",
      status: "ACTIVE" as const,
      dob: "1992-04-15",
      startDate: "2026-06-01",
      emergencyContactName: "Tom Johnson",
      emergencyContactPhone: "555-201-4499",
      medicalNotes: "None",
      coachNotes: "Prefers morning sessions",
    },
    {
      user: mikeUser,
      goal: "Build muscle (hypertrophy)",
      status: "ACTIVE" as const,
      dob: "1988-11-02",
      startDate: "2026-06-01",
      emergencyContactName: "Lisa Chen",
      emergencyContactPhone: "555-330-8899",
      medicalNotes: "Left shoulder - mild impingement, avoid heavy overhead loading",
      coachNotes: "Travels for work often - needs hotel-friendly options",
    },
    {
      user: alexUser,
      goal: "Powerlifting meet prep",
      status: "ACTIVE" as const,
      dob: "1995-07-22",
      startDate: "2026-06-15",
      emergencyContactName: "Maria Rivera",
      emergencyContactPhone: "555-410-2295",
      medicalNotes: "None",
      coachNotes: "Competing in November - peaking block",
    },
    {
      user: priyaUser,
      goal: "General fitness + habit building",
      status: "ACTIVE" as const,
      dob: "1990-01-30",
      startDate: "2026-07-01",
      emergencyContactName: "Raj Patel",
      emergencyContactPhone: "555-560-1199",
      medicalNotes: "Mild knee sensitivity - monitor squat depth",
      coachNotes: "New client - onboarding phase",
    },
  ];

  const clientRows = [];
  for (const c of clientSeed) {
    const [row] = await db
      .insert(clients)
      .values({
        userId: c.user.id,
        coachId: coach.id,
        goal: c.goal,
        status: c.status,
        dob: c.dob,
        startDate: c.startDate,
        emergencyContactName: c.emergencyContactName,
        emergencyContactPhone: c.emergencyContactPhone,
        medicalNotes: c.medicalNotes,
        coachNotes: c.coachNotes,
      })
      .returning();
    clientRows.push(row);
  }
  const [sarah, mike, alex, priya] = clientRows;

  // ---------------- Exercise Library ----------------
  const exerciseSeed = [
    ["Back Squat", "Strength", "Legs", "Barbell", "WEIGHT_REPS", "Bar on upper back, hips below knees at bottom, drive through mid-foot."],
    ["Bench Press", "Strength", "Chest", "Barbell", "WEIGHT_REPS", "Retract shoulder blades, bar to mid-chest, press to lockout."],
    ["Deadlift", "Strength", "Posterior Chain", "Barbell", "WEIGHT_REPS", "Neutral spine, bar over mid-foot, drive the floor away."],
    ["Overhead Press", "Strength", "Shoulders", "Barbell", "WEIGHT_REPS", "Brace core, press bar overhead, avoid excess lower-back arch."],
    ["Romanian Deadlift", "Strength", "Hamstrings/Glutes", "Barbell", "WEIGHT_REPS", "Soft knees, hinge at hips, bar stays close to legs."],
    ["Barbell Row", "Strength", "Back", "Barbell", "WEIGHT_REPS", "Hinge forward, row bar to lower ribs, control the negative."],
    ["Pull-Up", "Strength", "Back/Biceps", "Bodyweight", "REPS_ONLY", "Full hang to chin over the bar."],
    ["Front Squat", "Strength", "Legs", "Barbell", "WEIGHT_REPS", "Elbows high, torso upright, squat to depth."],
    ["Push Press", "Strength", "Shoulders", "Barbell", "WEIGHT_REPS", "Dip and drive, press bar overhead."],
    ["Walking Lunge", "Strength", "Legs", "Dumbbell", "WEIGHT_REPS", "Long step, back knee to floor, drive through the front heel."],
    ["Plank", "Core", "Core", "Bodyweight", "TIME", "Neutral spine, brace core, hold position."],
    ["Farmer Carry", "Conditioning", "Full Body", "Dumbbell/KB", "DISTANCE", "Stand tall, carry heavy, controlled steps."],
    ["Sled Push", "Conditioning", "Legs", "Sled", "DISTANCE", "Low shin angle, drive with the legs."],
    ["Box Jump", "Power", "Legs", "Box", "REPS_ONLY", "Soft landing, full hip extension at the top."],
    ["Power Clean", "Power", "Full Body", "Barbell", "WEIGHT_REPS", "Explosive triple extension, catch in the front rack."],
    ["Bicep Curl", "Accessory", "Arms", "Dumbbell", "WEIGHT_REPS", "Controlled tempo, no swinging."],
    ["Tricep Pushdown", "Accessory", "Arms", "Cable", "WEIGHT_REPS", "Elbows pinned, full extension."],
    ["Hip Flexor Stretch", "Mobility", "Hips", "Bodyweight", "TIME", "Half-kneeling, gentle pelvic tilt, hold stretch."],
    ["400m Run", "Cardio", "Full Body", "None", "TIME", "Steady pace, controlled breathing."],
    ["Row Erg 500m", "Cardio", "Full Body", "Rower", "TIME", "Legs-back-arms drive, controlled recovery."],
  ] as const;

  const exerciseRows = [];
  for (const [name, category, muscleGroup, equipment, measurementType, cues] of exerciseSeed) {
    const [row] = await db
      .insert(exercises)
      .values({ name, category, muscleGroup, equipment, measurementType: measurementType as any, cues })
      .returning();
    exerciseRows.push(row);
  }
  const exByName = new Map(exerciseRows.map((e) => [e.name, e]));

  // ---------------- Programs / Workout Builder (real calendar dates) ----------------
  async function createProgram(name: string, description: string, level: string, workoutSpecs: {
    date: string; label: string;
    items: { exercise: string; sets: number; reps: string; load: string; rpe: string; rest: number | null; notes?: string }[];
  }[]) {
    const [program] = await db.insert(programs).values({ name, description, level }).returning();
    for (const spec of workoutSpecs) {
      const [w] = await db
        .insert(workouts)
        .values({ programId: program.id, date: spec.date, title: spec.label })
        .returning();
      const [block] = await db.insert(workoutBlocks).values({ workoutId: w.id, order: 1, name: "" }).returning();
      let order = 1;
      for (const item of spec.items) {
        const ex = exByName.get(item.exercise)!;
        await db.insert(workoutExercises).values({
          blockId: block.id,
          order: order++,
          exerciseId: ex.id,
          sets: item.sets,
          reps: item.reps,
          load: item.load,
          targetRpe: item.rpe,
          restSec: item.rest,
          notes: item.notes ?? "",
        });
      }
    }
    return program;
  }

  const p1 = await createProgram("Strength Foundations - Phase 1", "4-week linear strength progression for new clients.", "Intermediate", [
    { date: "2026-06-01", label: "Lower A", items: [
      { exercise: "Back Squat", sets: 4, reps: "5", load: "75% 1RM", rpe: "7", rest: 150, notes: "Focus on depth and bar speed" },
      { exercise: "Romanian Deadlift", sets: 3, reps: "8", load: "-", rpe: "7", rest: 90 },
      { exercise: "Walking Lunge", sets: 3, reps: "10/leg", load: "-", rpe: "6", rest: 60 },
      { exercise: "Plank", sets: 3, reps: "-", load: "45 sec", rpe: "-", rest: 45 },
    ]},
    { date: "2026-06-03", label: "Upper A", items: [
      { exercise: "Bench Press", sets: 4, reps: "5", load: "75% 1RM", rpe: "7", rest: 150 },
      { exercise: "Barbell Row", sets: 4, reps: "8", load: "-", rpe: "7", rest: 90 },
      { exercise: "Pull-Up", sets: 3, reps: "AMRAP", load: "-", rpe: "8", rest: 90 },
      { exercise: "Tricep Pushdown", sets: 3, reps: "12", load: "-", rpe: "7", rest: 60 },
    ]},
    { date: "2026-06-08", label: "Lower A", items: [
      { exercise: "Back Squat", sets: 4, reps: "5", load: "77.5% 1RM", rpe: "8", rest: 150, notes: "Progression week" },
      { exercise: "Romanian Deadlift", sets: 3, reps: "8", load: "-", rpe: "7", rest: 90 },
      { exercise: "Walking Lunge", sets: 3, reps: "10/leg", load: "-", rpe: "7", rest: 60 },
      { exercise: "Plank", sets: 3, reps: "-", load: "60 sec", rpe: "-", rest: 45 },
    ]},
    { date: "2026-06-10", label: "Upper A", items: [
      { exercise: "Bench Press", sets: 4, reps: "5", load: "77.5% 1RM", rpe: "8", rest: 150 },
      { exercise: "Barbell Row", sets: 4, reps: "8", load: "-", rpe: "8", rest: 90 },
      { exercise: "Pull-Up", sets: 3, reps: "AMRAP", load: "-", rpe: "8", rest: 90 },
      { exercise: "Tricep Pushdown", sets: 3, reps: "12", load: "-", rpe: "8", rest: 60 },
    ]},
  ]);

  const p2 = await createProgram("Hypertrophy Block A", "6-week muscle-building block, push/pull split.", "Intermediate", [
    { date: "2026-06-01", label: "Push", items: [
      { exercise: "Bench Press", sets: 4, reps: "10", load: "65% 1RM", rpe: "7", rest: 90 },
      { exercise: "Overhead Press", sets: 3, reps: "12", load: "-", rpe: "7", rest: 75, notes: "Keep light - shoulder history" },
      { exercise: "Tricep Pushdown", sets: 3, reps: "15", load: "-", rpe: "8", rest: 60 },
    ]},
    { date: "2026-06-03", label: "Pull", items: [
      { exercise: "Barbell Row", sets: 4, reps: "10", load: "-", rpe: "7", rest: 90 },
      { exercise: "Pull-Up", sets: 3, reps: "AMRAP", load: "-", rpe: "8", rest: 90 },
      { exercise: "Bicep Curl", sets: 3, reps: "15", load: "-", rpe: "8", rest: 60 },
    ]},
  ]);

  const p3 = await createProgram("Powerlifting Peak Prep", "Meet-prep peaking block emphasizing the big three.", "Advanced", [
    { date: "2026-06-15", label: "Squat Focus", items: [
      { exercise: "Back Squat", sets: 5, reps: "3", load: "85% 1RM", rpe: "8", rest: 210, notes: "Peaking block - meet in November" },
      { exercise: "Front Squat", sets: 3, reps: "5", load: "-", rpe: "7", rest: 150 },
    ]},
  ]);

  // ---------------- Program Assignments ----------------
  await db.insert(assignments).values([
    { clientId: sarah.id, programId: p2.id, startDate: "2026-04-01", endDate: "2026-05-30", status: "COMPLETED" },
    { clientId: sarah.id, programId: p1.id, startDate: "2026-06-01", status: "ACTIVE" },
    { clientId: mike.id, programId: p2.id, startDate: "2026-06-01", status: "ACTIVE" },
    { clientId: alex.id, programId: p3.id, startDate: "2026-06-15", status: "ACTIVE" },
    { clientId: priya.id, programId: p1.id, startDate: "2026-07-01", status: "ACTIVE" },
  ]);

  // ---------------- Client Groups ----------------
  const [demoGroup] = await db
    .insert(clientGroups)
    .values({ coachId: coach.id, name: "Strength Cohort" })
    .returning();
  await db.insert(clientGroupMembers).values([
    { groupId: demoGroup.id, clientId: sarah.id },
    { groupId: demoGroup.id, clientId: mike.id },
  ]);

  // ---------------- Training Log ----------------
  const lifts = ["Back Squat", "Bench Press", "Deadlift", "Overhead Press"];
  const startWeights: Record<string, Record<string, number>> = {
    sarah: { "Back Squat": 135, "Bench Press": 95, Deadlift: 165, "Overhead Press": 65 },
    mike: { "Back Squat": 185, "Bench Press": 165, Deadlift: 225, "Overhead Press": 95 },
    alex: { "Back Squat": 225, "Bench Press": 185, Deadlift: 315, "Overhead Press": 115 },
    priya: { "Back Squat": 95, "Bench Press": 65, Deadlift: 115, "Overhead Press": 45 },
  };
  const progression = [0, 0, 5, 5, 10, 10];
  const sessionDates = ["2026-06-01", "2026-06-08", "2026-06-15", "2026-06-22", "2026-06-29", "2026-07-06"];
  const clientsByKey: Record<string, typeof sarah> = { sarah, mike, alex, priya };

  const trainingRows = [];
  for (const key of Object.keys(clientsByKey)) {
    const client = clientsByKey[key];
    for (const lift of lifts) {
      const base = startWeights[key][lift];
      let cum = 0;
      for (let i = 0; i < progression.length; i++) {
        cum += progression[i];
        const weight = base + cum;
        const date = sessionDates[i];
        for (let setNo = 1; setNo <= 3; setNo++) {
          trainingRows.push({
            clientId: client.id,
            exerciseId: exByName.get(lift)!.id,
            date,
            setNumber: setNo,
            weight,
            reps: 5,
            rpe: setNo === 3 ? 8 : 7,
            notes: "",
          });
        }
      }
    }
  }
  await db.insert(trainingLogs).values(trainingRows);

  // ---------------- Nutrition Log ----------------
  const nutritionRows = [
    [sarah, "2026-06-10", "Breakfast", "Oats + eggs + berries", 450, 30, 45, 15, 16, ""],
    [sarah, "2026-06-10", "Lunch", "Grilled chicken salad", 520, 45, 30, 20, 16, ""],
    [sarah, "2026-06-10", "Dinner", "Salmon + rice + veggies", 610, 42, 55, 22, 16, ""],
    [sarah, "2026-06-10", "Snack", "Greek yogurt + almonds", 280, 20, 15, 14, 8, ""],
    [sarah, "2026-06-11", "Breakfast", "Protein oats", 420, 28, 40, 14, 16, ""],
    [sarah, "2026-06-11", "Lunch", "Turkey wrap", 500, 40, 35, 18, 16, ""],
    [sarah, "2026-06-11", "Dinner", "Steak + sweet potato", 590, 40, 50, 20, 16, ""],
    [sarah, "2026-06-11", "Snack", "Cottage cheese + fruit", 250, 18, 12, 12, 8, ""],
    [mike, "2026-06-10", "Breakfast", "Bagel + eggs + PB", 650, 40, 60, 25, 20, ""],
    [mike, "2026-06-10", "Lunch", "Chipotle bowl", 700, 50, 55, 28, 16, "Traveling - hotel gym today"],
    [mike, "2026-06-10", "Dinner", "Chicken thighs + rice", 750, 55, 60, 30, 16, ""],
    [mike, "2026-06-10", "Snack", "Protein shake + banana", 350, 25, 20, 18, 8, ""],
    [mike, "2026-06-11", "Breakfast", "Protein pancakes", 620, 38, 58, 24, 20, ""],
    [mike, "2026-06-11", "Lunch", "Beef burrito bowl", 680, 48, 52, 26, 16, ""],
    [mike, "2026-06-11", "Dinner", "Salmon + potatoes", 720, 52, 58, 28, 16, ""],
    [mike, "2026-06-11", "Snack", "Trail mix", 320, 22, 18, 16, 8, ""],
    [alex, "2026-06-20", "Breakfast", "6 eggs + oats", 700, 45, 65, 28, 24, "Meet prep - higher calories"],
    [alex, "2026-06-20", "Lunch", "Double chicken burrito", 750, 55, 55, 30, 16, ""],
    [alex, "2026-06-20", "Dinner", "Steak + rice + veggies", 800, 58, 65, 32, 16, ""],
    [alex, "2026-06-20", "Snack", "Mass gainer shake", 300, 20, 20, 15, 8, ""],
    [priya, "2026-07-05", "Breakfast", "Greek yogurt parfait", 380, 22, 40, 12, 16, ""],
    [priya, "2026-07-05", "Lunch", "Turkey sandwich", 450, 30, 40, 15, 16, ""],
    [priya, "2026-07-05", "Dinner", "Grilled fish + veggies", 500, 32, 45, 18, 16, ""],
    [priya, "2026-07-05", "Snack", "Apple + peanut butter", 200, 15, 15, 10, 8, ""],
  ] as const;

  await db.insert(nutritionLogs).values(
    nutritionRows.map(([client, date, meal, description, calories, protein, carbs, fat, water, notes]) => ({
      clientId: (client as any).id,
      date: date as string,
      meal: meal as any,
      description: description as string,
      calories: calories as number,
      protein: protein as number,
      carbs: carbs as number,
      fat: fat as number,
      water: water as number,
      notes: notes as string,
    }))
  );

  // ---------------- Habit Tracker (expand weekly Y/N grid into daily rows) ----------------
  const weekStarts = ["2026-06-01", "2026-06-08", "2026-06-15"];
  function weekDates(startIso: string) {
    const start = new Date(startIso + "T00:00:00Z");
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(start);
      dt.setUTCDate(start.getUTCDate() + i);
      return dt.toISOString().slice(0, 10);
    });
  }
  const habitPatterns: [any, string, string[][]][] = [
    [sarah, "Sleep 7+ hrs", [["Y","Y","N","Y","Y","Y","Y"],["Y","Y","Y","Y","N","Y","Y"],["Y","Y","Y","Y","Y","Y","Y"]]],
    [sarah, "10k Steps", [["Y","N","Y","Y","N","Y","Y"],["Y","Y","Y","N","Y","Y","Y"],["Y","Y","Y","Y","Y","N","Y"]]],
    [mike, "Protein Goal Met", [["Y","Y","Y","N","Y","N","Y"],["Y","Y","N","Y","Y","N","Y"],["Y","Y","Y","Y","Y","Y","N"]]],
    [mike, "No Alcohol", [["Y","Y","N","Y","N","N","Y"],["Y","N","Y","Y","N","N","Y"],["Y","Y","Y","N","N","N","Y"]]],
    [alex, "Sleep 7+ hrs", [["Y","Y","Y","Y","Y","Y","Y"],["Y","Y","Y","Y","Y","N","Y"],["Y","Y","Y","Y","Y","Y","Y"]]],
    [alex, "Protein Goal Met", [["Y","Y","Y","Y","Y","Y","Y"],["Y","Y","Y","Y","N","Y","Y"],["Y","Y","Y","Y","Y","Y","Y"]]],
    [priya, "10k Steps", [["N","Y","N","Y","N","Y","N"],["Y","N","Y","N","Y","Y","N"],["Y","Y","N","Y","Y","N","Y"]]],
    [priya, "Mobility/Stretch", [["Y","N","Y","N","Y","N","Y"],["Y","Y","N","Y","N","Y","Y"],["Y","Y","Y","N","Y","Y","Y"]]],
  ];

  const habitRows: { clientId: number; habitName: string; date: string; completed: boolean }[] = [];
  for (const [client, habitName, weeks] of habitPatterns) {
    weekStarts.forEach((ws, weekIdx) => {
      const dates = weekDates(ws);
      weeks[weekIdx].forEach((val, dayIdx) => {
        habitRows.push({
          clientId: client.id,
          habitName,
          date: dates[dayIdx],
          completed: val === "Y",
        });
      });
    });
  }
  await db.insert(habitLogs).values(habitRows);

  // ---------------- Body Metrics ----------------
  await db.insert(bodyMetrics).values([
    { clientId: sarah.id, date: "2026-06-01", weight: 168, bodyFatPct: 0.28, waist: 32, chest: 36, arms: 12, hips: 39, thighs: 22, notes: "Starting check-in" },
    { clientId: sarah.id, date: "2026-06-15", weight: 165, bodyFatPct: 0.27, waist: 31.5, chest: 36, arms: 12, hips: 38.5, thighs: 21.5, notes: "" },
    { clientId: sarah.id, date: "2026-07-01", weight: 162, bodyFatPct: 0.255, waist: 31, chest: 36, arms: 12.2, hips: 38, thighs: 21, notes: "Good progress on fat-loss goal" },
    { clientId: mike.id, date: "2026-06-01", weight: 178, bodyFatPct: 0.16, waist: 33, chest: 42, arms: 15, hips: 40, thighs: 23, notes: "Starting check-in" },
    { clientId: mike.id, date: "2026-06-15", weight: 180, bodyFatPct: 0.155, waist: 33, chest: 42.5, arms: 15.3, hips: 40, thighs: 23.2, notes: "" },
    { clientId: mike.id, date: "2026-07-01", weight: 182, bodyFatPct: 0.15, waist: 33, chest: 43, arms: 15.5, hips: 40, thighs: 23.5, notes: "Lean mass trending up" },
    { clientId: alex.id, date: "2026-06-15", weight: 198, bodyFatPct: 0.18, waist: 35, chest: 40, arms: 15, hips: 41, thighs: 24, notes: "Starting check-in - meet prep" },
    { clientId: alex.id, date: "2026-06-29", weight: 199, bodyFatPct: 0.18, waist: 35, chest: 40, arms: 15, hips: 41, thighs: 24, notes: "Holding weight class" },
    { clientId: alex.id, date: "2026-07-06", weight: 198, bodyFatPct: 0.175, waist: 35, chest: 40.2, arms: 15.2, hips: 41, thighs: 24, notes: "" },
    { clientId: priya.id, date: "2026-07-01", weight: 145, bodyFatPct: 0.26, waist: 30, chest: 34, arms: 11, hips: 37, thighs: 20, notes: "Onboarding check-in" },
  ]);

  console.log("Seed complete.");
  console.log("Coach login: coach@example.com / coach123");
  console.log("Athlete logins: sarah@example.com, mike@example.com, alex@example.com, priya@example.com / athlete123");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
