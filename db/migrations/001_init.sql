create sequence dadbod.sync_seq;

create function dadbod.bump_seq() returns trigger
language plpgsql
set search_path = dadbod
as $$
begin
  new.seq := nextval('dadbod.sync_seq');
  return new;
end
$$;

create table dadbod.users (
  id             uuid primary key default gen_random_uuid(),
  google_sub     text unique not null,
  email          text not null,
  name           text,
  program_start  date not null default current_date,
  created_at     timestamptz not null default now()
);

create table dadbod.sessions (
  id               uuid primary key,
  user_id          uuid not null references dadbod.users(id),
  day_key          text not null check (day_key in ('mon','tue','wed','thu','fri','sat','sun')),
  program_version  int not null,
  session_date     date not null,
  started_at       timestamptz not null,
  finished_at      timestamptz,
  effort           int check (effort between 1 and 10),
  note             text,
  updated_at       timestamptz not null,
  deleted_at       timestamptz,
  seq              bigint not null,
  unique (user_id, id)
);

create table dadbod.set_logs (
  id           uuid primary key,
  user_id      uuid not null,
  session_id   uuid not null,
  exercise_id  text not null,
  set_no       int not null check (set_no between 1 and 20),
  weight_kg    real check (weight_kg >= 0),
  reps         int check (reps >= 0),
  seconds      int check (seconds >= 0),
  done_at      timestamptz not null,
  updated_at   timestamptz not null,
  deleted_at   timestamptz,
  seq          bigint not null,
  foreign key (user_id, session_id) references dadbod.sessions(user_id, id)
);
create index set_logs_exercise on dadbod.set_logs (user_id, exercise_id, done_at desc);

create table dadbod.journal_entries (
  id           uuid primary key,
  user_id      uuid not null references dadbod.users(id),
  entry_date   date not null,
  energy       int check (energy between 1 and 5),
  sleep_hours  real check (sleep_hours between 0 and 24),
  soreness     int check (soreness between 1 and 5),
  knee_pain    int check (knee_pain between 0 and 10),
  effort       int check (effort between 1 and 10),
  note         text,
  updated_at   timestamptz not null,
  deleted_at   timestamptz,
  seq          bigint not null
);

create table dadbod.cricket_logs (
  id            uuid primary key,
  user_id       uuid not null references dadbod.users(id),
  weekend_of    date not null,
  matches       int not null check (matches between 0 and 10),
  overs_bowled  real not null check (overs_bowled >= 0),
  knee_pain     int check (knee_pain between 0 and 10),
  note          text,
  updated_at    timestamptz not null,
  deleted_at    timestamptz,
  seq           bigint not null
);

create table dadbod.body_metrics (
  id           uuid primary key,
  user_id      uuid not null references dadbod.users(id),
  measured_on  date not null,
  weight_kg    real,
  waist_cm     real,
  updated_at   timestamptz not null,
  deleted_at   timestamptz,
  seq          bigint not null
);

create table dadbod.exercise_media (
  exercise_id   text primary key,
  mw_id         int,
  video_url     text,
  steps         jsonb,
  fetched_at    timestamptz not null default now()
);

create trigger sessions_seq before insert or update on dadbod.sessions for each row execute function dadbod.bump_seq();
create trigger set_logs_seq before insert or update on dadbod.set_logs for each row execute function dadbod.bump_seq();
create trigger journal_entries_seq before insert or update on dadbod.journal_entries for each row execute function dadbod.bump_seq();
create trigger cricket_logs_seq before insert or update on dadbod.cricket_logs for each row execute function dadbod.bump_seq();
create trigger body_metrics_seq before insert or update on dadbod.body_metrics for each row execute function dadbod.bump_seq();

create index sessions_pull on dadbod.sessions (user_id, seq);
create index set_logs_pull on dadbod.set_logs (user_id, seq);
create index journal_entries_pull on dadbod.journal_entries (user_id, seq);
create index cricket_logs_pull on dadbod.cricket_logs (user_id, seq);
create index body_metrics_pull on dadbod.body_metrics (user_id, seq);
