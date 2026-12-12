-- Careers portal: initial schema
-- Run in the Supabase SQL editor, or with `supabase db push`.

create extension if not exists "pgcrypto";

-- ---------- Enums ----------
create type staff_role as enum ('admin', 'recruiter', 'hiring_manager');
create type job_status as enum ('draft', 'open', 'closed');
create type job_visibility as enum ('public', 'internal');
create type employment_type as enum ('full_time', 'part_time', 'contract', 'internship');
create type work_mode as enum ('onsite', 'remote', 'hybrid');
create type application_status as enum ('active', 'rejected', 'hired', 'withdrawn');
create type application_source as enum ('careers_site', 'referral', 'internal', 'other');
create type interview_status as enum ('scheduled', 'completed', 'cancelled', 'no_show');

-- ---------- Staff ----------
create table departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  role staff_role not null default 'hiring_manager',
  department_id uuid references departments(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Profiles are created by the API the first time a staff member signs in with an
-- email on ALLOWED_EMAIL_DOMAIN. Emails listed in ADMIN_EMAILS start as admins.

-- ---------- Jobs ----------
create table jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  department_id uuid references departments(id) on delete set null,
  location text not null default '',
  employment_type employment_type not null default 'full_time',
  work_mode work_mode not null default 'onsite',
  description text not null default '',
  requirements text not null default '',
  salary_range text,
  status job_status not null default 'draft',
  visibility job_visibility not null default 'public',
  hiring_manager_id uuid references profiles(id) on delete set null,
  created_by uuid references profiles(id) on delete set null,
  questions jsonb not null default '[]'::jsonb, -- [{ "id": "q1", "label": "...", "required": true }]
  published_at timestamptz,
  closes_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index jobs_status_idx on jobs (status, visibility);

-- ---------- Pipeline ----------
create table pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  position int not null,
  is_terminal boolean not null default false
);

insert into pipeline_stages (name, position, is_terminal) values
  ('Applied', 1, false),
  ('Screening', 2, false),
  ('Interview', 3, false),
  ('Offer', 4, false),
  ('Hired', 5, true),
  ('Rejected', 6, true);

-- ---------- Candidates and applications ----------
-- Candidates sign in with Google. One row per candidate auth user.
create table candidates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  linkedin_url text,
  portfolio_url text,
  created_at timestamptz not null default now()
);

create table applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  candidate_id uuid not null references candidates(id) on delete cascade,
  stage_id uuid not null references pipeline_stages(id),
  status application_status not null default 'active',
  source application_source not null default 'careers_site',
  resume_path text,
  cover_letter text,
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, candidate_id)
);
create index applications_job_idx on applications (job_id, stage_id);

create table stage_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references applications(id) on delete cascade,
  from_stage_id uuid references pipeline_stages(id),
  to_stage_id uuid not null references pipeline_stages(id),
  changed_by uuid references profiles(id) on delete set null,
  note text,
  changed_at timestamptz not null default now()
);

create table notes (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references applications(id) on delete cascade,
  author_id uuid references profiles(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create table feedback (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references applications(id) on delete cascade,
  author_id uuid references profiles(id) on delete set null,
  rating int not null check (rating between 1 and 5),
  recommendation text check (recommendation in ('strong_yes', 'yes', 'no', 'strong_no')),
  comments text,
  created_at timestamptz not null default now()
);

create table interviews (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references applications(id) on delete cascade,
  interviewer_id uuid references profiles(id) on delete set null,
  scheduled_at timestamptz not null,
  duration_minutes int not null default 45,
  mode text not null default 'video', -- video | phone | onsite
  meeting_link text,
  status interview_status not null default 'scheduled',
  created_at timestamptz not null default now()
);

-- ---------- updated_at ----------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger jobs_touch before update on jobs
  for each row execute function public.touch_updated_at();
create trigger applications_touch before update on applications
  for each row execute function public.touch_updated_at();

-- ---------- Row level security ----------
-- The Express API uses the service role key and enforces roles itself.
-- RLS is a safety net: the anon key can only read open public jobs and departments,
-- and signed-in users can read their own profile or candidate row.
alter table departments enable row level security;
alter table profiles enable row level security;
alter table jobs enable row level security;
alter table pipeline_stages enable row level security;
alter table candidates enable row level security;
alter table applications enable row level security;
alter table stage_history enable row level security;
alter table notes enable row level security;
alter table feedback enable row level security;
alter table interviews enable row level security;

create policy "public read departments" on departments for select using (true);
create policy "public read open jobs" on jobs for select
  using (status = 'open' and visibility = 'public');
create policy "read own profile" on profiles for select
  using (auth.uid() = id);
create policy "read own candidate row" on candidates for select
  using (auth.uid() = user_id);

-- ---------- Storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes', 'resumes', false, 5242880,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do nothing;
-- No storage policies: only the service role (the API) can read or write resumes.
