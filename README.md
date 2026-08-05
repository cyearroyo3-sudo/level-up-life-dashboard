# Level Up Life Dashboard

A Next.js (App Router) dashboard for tracking an agent roster and monthly
production, backed by Supabase for auth and data storage.

- **Admins** manage the agent roster and log/edit each agent's monthly
  production numbers.
- **Agents** sign in and see only their own production history.

Access is enforced both in the app and at the database level via Postgres
Row Level Security, so the rules hold even if someone calls the Supabase API
directly.

## 1. Create a Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run the migration in
   [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql).
   This creates the `profiles`, `agents`, and `monthly_production` tables,
   the triggers that keep them in sync, and all RLS policies.
3. In **Project Settings > API**, copy the **Project URL** and **anon
   public** key.
4. In **Authentication > Sign In / Providers**, make sure **Email** is
   enabled. By default new sign-ups require email confirmation — you can
   turn that off in **Authentication > Sign In / Email** while testing, or
   leave it on for production.

New sign-ups are created with the `agent` role and no linked agent record.
To make yourself an admin, run this in the SQL editor after signing up:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

To let an agent see their own numbers, link their profile to an agent row
(as an admin, from the SQL editor or a future admin UI):

```sql
update public.agents set profile_id = '<their auth user id>' where id = '<agent id>';
```

## 2. Configure environment variables

```bash
cp .env.local.example .env.local
```

Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from
step 1.

## 3. Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You'll be redirected to
`/login`; use the **Sign up** link to create the first account, then promote
it to `admin` with the SQL above.

## 4. Deploy to Vercel

1. Push this repo to GitHub (already done if you're reading this from the
   repo).
2. In Vercel, **Add New Project** and import the repo.
3. Add the two environment variables from `.env.local` in the Vercel
   project's **Settings > Environment Variables**.
4. Deploy. Vercel auto-detects Next.js — no build config needed.
5. In Supabase, add your Vercel deployment URL (and
   `http://localhost:3000` for local dev) to **Authentication > URL
   Configuration > Redirect URLs**, since email confirmation links redirect
   through `/auth/callback`.

## Project structure

```
supabase/migrations/0001_init.sql   Database schema, triggers, and RLS policies
src/lib/supabase/                   Supabase client helpers (browser, server, middleware)
src/lib/actions/                    Server actions (auth, agents, production)
src/lib/types/database.ts           Hand-written row types for the three tables
middleware.ts                       Route protection (redirects signed-out users to /login)
src/app/login, src/app/signup       Auth pages
src/app/dashboard                   Overview, agent roster, agent detail + production log
```

## Tech stack

- [Next.js](https://nextjs.org) App Router, TypeScript, Tailwind CSS
- [Supabase](https://supabase.com) for Postgres, Auth, and Row Level Security
- Server Actions for all writes (no separate API layer)
