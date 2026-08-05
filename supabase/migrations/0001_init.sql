-- Level Up Life Dashboard: initial schema
-- Agents + monthly production tracking, with role-based access via Supabase Auth.
--
-- Roles:
--   admin  - manages the agent roster and enters/edits every agent's monthly production
--   agent  - can only view their own agent record and their own monthly production history
--
-- Run this in the Supabase SQL editor (or via `supabase db push`) on a fresh project.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- profiles: one row per auth.users row, created automatically on sign up.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'agent' check (role in ('admin', 'agent')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Login profile for every authenticated user, with role (admin/agent).';

-- security-definer helper so RLS policies can check the caller's role
-- without recursively querying profiles under RLS.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Auto-create a profile row whenever a new auth user signs up.
-- New users default to the 'agent' role; promote to 'admin' manually in SQL:
--   update public.profiles set role = 'admin' where email = 'you@example.com';
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- generic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------------
-- agents: the roster. Optionally linked to a login (profile_id) so an agent
-- can sign in and see their own numbers; admins can also manage agents who
-- have no login of their own yet.
-- ---------------------------------------------------------------------------
create table if not exists public.agents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles (id) on delete set null,
  full_name text not null,
  email text,
  phone text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  hire_date date,
  monthly_target numeric(12, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists agents_profile_id_idx on public.agents (profile_id);

drop trigger if exists set_agents_updated_at on public.agents;
create trigger set_agents_updated_at
  before update on public.agents
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------------
-- monthly_production: one row per agent per calendar month.
-- ---------------------------------------------------------------------------
create table if not exists public.monthly_production (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents (id) on delete cascade,
  period_month smallint not null check (period_month between 1 and 12),
  period_year smallint not null check (period_year between 2000 and 2100),
  production_amount numeric(12, 2) not null default 0,
  units_sold integer not null default 0,
  commission_amount numeric(12, 2) not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (agent_id, period_year, period_month)
);

create index if not exists monthly_production_agent_idx on public.monthly_production (agent_id);
create index if not exists monthly_production_period_idx on public.monthly_production (period_year, period_month);

drop trigger if exists set_monthly_production_updated_at on public.monthly_production;
create trigger set_monthly_production_updated_at
  before update on public.monthly_production
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.agents enable row level security;
alter table public.monthly_production enable row level security;

-- profiles: everyone can see their own profile; admins can see/manage all.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_admin_insert" on public.profiles;
create policy "profiles_admin_insert"
  on public.profiles for insert
  with check (public.is_admin());

drop policy if exists "profiles_admin_delete" on public.profiles;
create policy "profiles_admin_delete"
  on public.profiles for delete
  using (public.is_admin());

-- agents: admins have full access; an agent can read only their own row.
drop policy if exists "agents_select_own_or_admin" on public.agents;
create policy "agents_select_own_or_admin"
  on public.agents for select
  using (profile_id = auth.uid() or public.is_admin());

drop policy if exists "agents_admin_insert" on public.agents;
create policy "agents_admin_insert"
  on public.agents for insert
  with check (public.is_admin());

drop policy if exists "agents_admin_update" on public.agents;
create policy "agents_admin_update"
  on public.agents for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "agents_admin_delete" on public.agents;
create policy "agents_admin_delete"
  on public.agents for delete
  using (public.is_admin());

-- monthly_production: admins have full access; an agent can read only rows
-- belonging to the agent record linked to their own login.
drop policy if exists "production_select_own_or_admin" on public.monthly_production;
create policy "production_select_own_or_admin"
  on public.monthly_production for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.agents
      where agents.id = monthly_production.agent_id
        and agents.profile_id = auth.uid()
    )
  );

drop policy if exists "production_admin_insert" on public.monthly_production;
create policy "production_admin_insert"
  on public.monthly_production for insert
  with check (public.is_admin());

drop policy if exists "production_admin_update" on public.monthly_production;
create policy "production_admin_update"
  on public.monthly_production for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "production_admin_delete" on public.monthly_production;
create policy "production_admin_delete"
  on public.monthly_production for delete
  using (public.is_admin());
