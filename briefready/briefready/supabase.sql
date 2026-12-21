create table projects (
  id bigint generated always as identity primary key,
  title text not null,
  outcome text not null,
  lessons text,
  original_message text,
  created_at timestamptz default now()
);
alter table projects enable row level security;
-- The server uses the service_role key, which bypasses RLS.
 
