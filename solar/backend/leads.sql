-- Website leads (opt-in "Call me back" card). Run once in Supabase → SQL Editor.
-- Only the new-lead server function can write here; nobody can read leads from the browser.
create table if not exists public.leads (
  id bigint generated always as identity primary key,
  name text not null,
  mobile text not null,
  city text,
  interest text,
  message text,
  page text,
  consent boolean not null default false,
  ip_hash text,
  whatsapp_sent boolean not null default false,
  status text not null default 'new',      -- new | contacted | closed
  created_at timestamptz not null default now()
);
alter table public.leads enable row level security;   -- no policies = no browser access
create index if not exists leads_ip_time on public.leads (ip_hash, created_at);
