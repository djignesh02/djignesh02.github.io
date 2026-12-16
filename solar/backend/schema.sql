-- SolarLab credits schema for Supabase. Run once in Supabase → SQL Editor → New query → Run.
-- Credits can only change through the functions below; the browser has read-only access.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  credits integer not null default 10 check (credits >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.credit_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  delta integer not null,
  reason text not null,
  ref text unique,                    -- Razorpay payment id for top-ups (prevents double grants)
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  order_id text primary key,          -- Razorpay order id
  user_id uuid not null references auth.users(id) on delete cascade,
  amount_paise integer not null,
  credits integer not null,
  status text not null default 'created',  -- created | paid
  payment_id text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists public.projects (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.profiles   enable row level security;
alter table public.credit_log enable row level security;
alter table public.payments   enable row level security;
alter table public.projects   enable row level security;

-- read your own rows only; no insert/update policies, so credits cannot be edited from the browser
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select using (auth.uid() = id);
drop policy if exists "own log" on public.credit_log;
create policy "own log" on public.credit_log for select using (auth.uid() = user_id);
drop policy if exists "own payments" on public.payments;
create policy "own payments" on public.payments for select using (auth.uid() = user_id);
drop policy if exists "own projects read" on public.projects;
create policy "own projects read" on public.projects for select using (auth.uid() = user_id);
drop policy if exists "own projects delete" on public.projects;
create policy "own projects delete" on public.projects for delete using (auth.uid() = user_id);

-- 10 free credits for every new account
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, credits) values (new.id, new.email, 10)
  on conflict (id) do nothing;
  insert into public.credit_log (user_id, delta, reason) values (new.id, 10, 'welcome');
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- spend one credit (simulation / report). Returns the remaining balance.
create or replace function public.spend_credit(p_reason text) returns integer
language plpgsql security definer set search_path = public as $$
declare left_ integer;
begin
  if auth.uid() is null then raise exception 'NOT_SIGNED_IN'; end if;
  if p_reason not in ('simulation','report') then raise exception 'BAD_REASON'; end if;
  update public.profiles set credits = credits - 1
    where id = auth.uid() and credits > 0
    returning credits into left_;
  if left_ is null then raise exception 'NO_CREDITS'; end if;
  insert into public.credit_log (user_id, delta, reason) values (auth.uid(), -1, p_reason);
  return left_;
end $$;

-- save a project and spend one credit in the same transaction
create or replace function public.save_project(p_title text, p_data jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare left_ integer;
begin
  if auth.uid() is null then raise exception 'NOT_SIGNED_IN'; end if;
  if octet_length(p_data::text) > 200000 then raise exception 'PROJECT_TOO_LARGE'; end if;
  update public.profiles set credits = credits - 1
    where id = auth.uid() and credits > 0
    returning credits into left_;
  if left_ is null then raise exception 'NO_CREDITS'; end if;
  insert into public.projects (user_id, title, data) values (auth.uid(), left(p_title, 140), p_data);
  insert into public.credit_log (user_id, delta, reason) values (auth.uid(), -1, 'save');
  return left_;
end $$;

-- grant credits for a verified payment (called only by the server functions with the service key)
create or replace function public.grant_payment(p_order_id text, p_payment_id text) returns integer
language plpgsql security definer set search_path = public as $$
declare p public.payments; left_ integer;
begin
  select * into p from public.payments where order_id = p_order_id for update;
  if not found then raise exception 'UNKNOWN_ORDER'; end if;
  if p.status = 'paid' then
    select credits into left_ from public.profiles where id = p.user_id; return left_;  -- idempotent
  end if;
  update public.payments set status = 'paid', payment_id = p_payment_id, paid_at = now() where order_id = p_order_id;
  update public.profiles set credits = credits + p.credits where id = p.user_id returning credits into left_;
  insert into public.credit_log (user_id, delta, reason, ref) values (p.user_id, p.credits, 'purchase', p_payment_id);
  return left_;
end $$;

revoke all on function public.grant_payment(text, text) from public, anon, authenticated;
grant execute on function public.spend_credit(text) to authenticated;
grant execute on function public.save_project(text, jsonb) to authenticated;
