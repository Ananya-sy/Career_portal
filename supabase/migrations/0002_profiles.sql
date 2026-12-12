-- Careers portal: candidate profile fields (Workday-style profile page)
-- Run once in the Supabase SQL Editor after 0001_init.sql.

alter table candidates
  add column if not exists headline text,
  add column if not exists location text,
  add column if not exists about text,
  add column if not exists avatar_url text,
  add column if not exists skills text[] not null default '{}',
  add column if not exists experience jsonb not null default '[]'::jsonb,  -- [{ title, company, start, end, description }]
  add column if not exists education jsonb not null default '[]'::jsonb,   -- [{ school, degree, start, end }]
  add column if not exists resume_path text,
  add column if not exists resume_name text,
  add column if not exists resume_uploaded_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

drop trigger if exists candidates_touch on candidates;
create trigger candidates_touch before update on candidates
  for each row execute function public.touch_updated_at();
