# Coaching Hub

A full-stack coaching platform combining a CoachRx-style workout builder and exercise history with TrainHeroic-style leaderboards. Built with Next.js, Postgres, and Drizzle ORM — deployable for free on Vercel + Neon.

## Features

**Coach side**
- Client management: add clients (creates their login), search/filter by name, email, goal, or status
- Exercise library (CRUD)
- Workout Builder: design programs day-by-day (week, day, exercise, sets/reps/load/RPE/rest)
- Assign programs to clients, track assignment history
- View any client's training log, nutrition log, habit tracker, and body metrics; log on their behalf
- Personal Records per client (auto-calculated from the training log, Epley 1RM formula)
- Leaderboards: top lift by exercise, consistency (sets logged), habit consistency, body composition change

**Athlete side**
- Dashboard with their assigned program and a one-tap link to log each day's workout
- Log training sets, meals/macros, daily habits, and body-metric check-ins from any device
- View their own Personal Records and full training history
- Leaderboards (see how they stack up against their coach's other clients)

Everything recalculates live — no spreadsheet, no manual math.

## Tech stack

- **Next.js 16** (App Router, Server Actions, TypeScript)
- **Postgres** via **Drizzle ORM** (`drizzle-orm` + `pg` — no native binary engine required, so it works in restricted/offline build environments too)
- **Tailwind CSS 4**
- Auth: hand-rolled email/password login, `bcryptjs` password hashing, `jose`-signed JWT session cookie, `proxy.ts` (Next 16's renamed middleware) protecting `/coach/*` and `/athlete/*` by role

## Local setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up Postgres.** Either run one locally, or grab a free instance from [Neon](https://neon.tech) (recommended — the same connection string will work when you deploy).

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Fill in `DATABASE_URL` with your Postgres connection string, and generate a `JWT_SECRET`:
   ```bash
   openssl rand -base64 32
   ```

4. **Push the schema and seed sample data**
   ```bash
   npm run db:push
   npm run db:seed
   ```
   This creates one coach and four sample athletes with several months of realistic training/nutrition/habit history, so you can see how everything connects before entering your own data.

   | Role | Email | Password |
   |---|---|---|
   | Coach | coach@example.com | coach123 |
   | Athlete | sarah@example.com | athlete123 |
   | Athlete | mike@example.com | athlete123 |
   | Athlete | alex@example.com | athlete123 |
   | Athlete | priya@example.com | athlete123 |

   **Change these passwords (or reseed with your own) before giving anyone real access.**

5. **Run it**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Deploying for free (Vercel + Neon)

1. Push this project to a GitHub repo.
2. Create a free Postgres database at [neon.tech](https://neon.tech) and copy its connection string.
3. Go to [vercel.com/new](https://vercel.com/new), import the repo.
4. Add environment variables in the Vercel project settings:
   - `DATABASE_URL` — your Neon connection string
   - `JWT_SECRET` — a long random string (`openssl rand -base64 32`)
5. Deploy. After the first deploy, run the schema push and seed once against the production database:
   ```bash
   DATABASE_URL="<your neon url>" npm run db:push
   DATABASE_URL="<your neon url>" npm run db:seed
   ```
   (Run this from your own machine or any environment with the repo checked out — it just needs network access to your Neon database.)
6. You'll get a `https://your-project.vercel.app` URL. Share the athlete logins with your clients.

To remove the demo data once you're ready for real clients, connect to your database and clear the tables, then create your real client accounts from **Clients → Add Client** in the app (this creates each client's login automatically).

## Project structure

```
src/
  app/
    coach/            # coach-only pages (protected by proxy.ts)
    athlete/          # athlete-only pages (protected by proxy.ts)
    login/            # shared login page
    api/auth/         # login/logout API routes
    actions.ts        # all server actions (mutations), authorization-checked
  components/         # shared UI (Nav, Tabs, Card, Badge, etc.)
  db/
    schema.ts         # Drizzle schema (11 tables)
    seed.ts           # sample data seed script
    index.ts          # db client
  lib/
    auth.ts           # password hashing + JWT session signing
    session.ts        # server-side session helpers
    authz.ts           # per-client access control
    currentClient.ts   # resolves the logged-in athlete's client record
    queries.ts         # all data-access + leaderboard calculations
    calc.ts             # 1RM formula and small pure helpers
  proxy.ts            # route protection (Next 16's renamed middleware.ts)
```

## Notes on this build

- **Next.js 16**: the `middleware.ts` convention was renamed to `proxy.ts` in this version — this project already uses the new name.
- **Why Drizzle instead of Prisma**: this project was built in a sandboxed environment where Prisma's engine-binary download endpoint was network-blocked. Drizzle + `pg` needs no native binary download, so it's also a safer default for CI/restricted networks. If you'd rather use Prisma, the schema in `src/db/schema.ts` maps over directly.
- Passwords are bcrypt-hashed; sessions are stateless signed JWTs in an httpOnly cookie (30-day expiry). There's no email-verification or password-reset flow yet — for a small coaching business this is usually fine, but add one before handling sensitive data at scale.
