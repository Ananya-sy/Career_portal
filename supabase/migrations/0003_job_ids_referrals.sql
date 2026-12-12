-- 0003: readable Job IDs (TFZ-1001, TFZ-1002, ...) and employee referrals.
-- Safe to run more than once.

-- ---------- Job IDs ----------
create sequence if not exists job_code_seq start 1001;

alter table jobs add column if not exists job_code text;

-- Give existing jobs an ID, oldest first.
with ordered as (
  select id from jobs where job_code is null order by created_at, id
)
update jobs j
set job_code = 'TFZ-' || nextval('job_code_seq')
from ordered o
where j.id = o.id;

alter table jobs alter column job_code set default ('TFZ-' || nextval('job_code_seq'));
alter table jobs alter column job_code set not null;
create unique index if not exists jobs_job_code_key on jobs (job_code);

-- ---------- Referrals ----------
alter table applications add column if not exists referred_by uuid references profiles(id) on delete set null;
alter table applications add column if not exists referral_note text;
create index if not exists applications_referred_by_idx on applications (referred_by);
