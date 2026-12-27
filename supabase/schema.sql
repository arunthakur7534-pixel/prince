-- =============================================================================
-- RBSS Power Gym — Complete Supabase PostgreSQL Schema + Strict RLS Policies
-- Free Tier Compatible (PostgreSQL + Auth + Storage)
-- Run this entire script inside: Supabase Dashboard -> SQL Editor -> New Query
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. ENUMS
-- -----------------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('admin', 'trainer', 'member');
exception when duplicate_object then null; end $$;

do $$ begin
  create type membership_status as enum ('pending', 'active', 'expired', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

-- -----------------------------------------------------------------------------
-- 2. TABLES (12 Required Core Tables + Optional Fitness Tips)
-- -----------------------------------------------------------------------------

-- 2.1 profiles (mirrors auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  role user_role not null default 'member',
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.2 trainers
create table if not exists public.trainers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  trainer_code text not null unique,
  full_name text not null,
  email text not null unique,
  phone text not null,
  specialization text not null default 'Strength & Conditioning',
  experience_years integer not null default 1 check (experience_years >= 0),
  shift text not null default 'Morning (6:00 AM - 12:00 PM)',
  bio text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.3 members
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  member_code text not null unique, -- e.g. RBSS-2026-0001
  qr_token text not null unique default ('RBSS-QR-' || encode(gen_random_bytes(8), 'hex')),
  full_name text not null,
  email text not null unique,
  phone text not null,
  gender text check (gender in ('male', 'female', 'other')),
  date_of_birth date,
  address text,
  emergency_contact text,
  fitness_goal text default 'Muscle Gain & Strength',
  assigned_trainer_id uuid references public.trainers(id) on delete set null,
  joined_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.4 membership_plans
create table if not exists public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique, -- monthly, 3-months, 6-months, yearly-premium
  name text not null,
  duration_days integer not null check (duration_days > 0),
  price_inr numeric(10, 2) not null check (price_inr >= 0),
  description text,
  features text[] not null default '{}',
  is_popular boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.5 memberships (only ACTIVE after Admin payment approval)
create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  plan_id uuid not null references public.membership_plans(id) on delete restrict,
  start_date date,
  expiry_date date,
  status membership_status not null default 'pending',
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (expiry_date is null or start_date is null or expiry_date >= start_date)
);

-- 2.6 payments (manual UPI QR + UTR + screenshot proof)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  membership_id uuid references public.memberships(id) on delete set null,
  plan_id uuid not null references public.membership_plans(id) on delete restrict,
  amount_inr numeric(10, 2) not null check (amount_inr > 0),
  payment_method text not null default 'UPI',
  utr_number text not null unique,
  screenshot_path text, -- path inside Supabase Storage bucket 'payment-proofs'
  status payment_status not null default 'pending',
  rejection_reason text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.7 attendance (prevents duplicate entry per member per day)
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  attendance_date date not null default current_date,
  check_in_time timestamptz not null default now(),
  check_in_method text not null default 'qr' check (check_in_method in ('qr', 'manual')),
  recorded_by uuid references public.profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  unique (member_id, attendance_date)
);

-- 2.8 exercises
create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Chest Workout' check (category in (
    'Chest Workout',
    'Back Workout',
    'Shoulder Workout',
    'Biceps Workout',
    'Triceps Workout',
    'Legs Workout',
    'Abs Workout',
    'Cardio'
  )),
  muscle_group text not null,
  equipment text not null default 'Barbell',
  difficulty text not null default 'Intermediate' check (difficulty in ('Beginner', 'Intermediate', 'Advanced')),
  default_sets text not null default '3',
  default_reps text not null default '10-12',
  default_rest text not null default '60s',
  image_url text,
  instructions text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.9 workout_plans
create table if not exists public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references public.members(id) on delete cascade,
  trainer_id uuid references public.trainers(id) on delete set null,
  title text not null,
  goal text not null,
  level text not null default 'Intermediate',
  duration_weeks integer not null default 6 check (duration_weeks > 0),
  days_json jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.10 diet_plans
create table if not exists public.diet_plans (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references public.members(id) on delete cascade,
  trainer_id uuid references public.trainers(id) on delete set null,
  title text not null,
  goal text not null,
  daily_calories integer not null default 2200 check (daily_calories > 0),
  protein_g integer not null default 140,
  carbs_g integer not null default 220,
  fats_g integer not null default 65,
  water_liters numeric(3, 1) not null default 3.5,
  meals_json jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.11 notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_profile_id uuid references public.profiles(id) on delete cascade,
  recipient_member_id uuid references public.members(id) on delete cascade,
  title text not null,
  message text not null,
  category text not null default 'info' check (category in ('payment', 'expiry', 'workout', 'diet', 'attendance', 'info')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2.12 gym_settings (single-row configuration table)
create table if not exists public.gym_settings (
  id integer primary key default 1 check (id = 1),
  gym_name text not null default 'RBSS Power Gym',
  tagline text not null default 'Strength · Discipline · Power',
  logo_url text, -- path/URL in Supabase Storage bucket 'gym-assets'
  upi_id text not null default 'rbsspowergym@upi',
  upi_payee_name text not null default 'RBSS Power Gym',
  upi_qr_url text,
  owner_name text not null default 'Gym Owner',
  owner_mobile text not null default '+91 88776 99451',
  whatsapp_number text not null default '918877699451',
  support_email text not null default 'rbsspowergym@gmail.com',
  gym_address text not null default 'Main Road, Near City Square, Jamshedpur, Jharkhand',
  google_maps_url text not null default 'https://maps.google.com/?q=RBSS+Power+Gym',
  opening_hours text not null default '5:30 AM – 10:00 PM (Mon–Sat) · 6:30 AM – 12:00 PM (Sun)',
  expiry_reminder_days integer not null default 7,
  updated_at timestamptz not null default now()
);

-- Helpful performance indexes
create index if not exists idx_members_trainer on public.members(assigned_trainer_id);
create index if not exists idx_memberships_member_status on public.memberships(member_id, status);
create index if not exists idx_payments_status on public.payments(status);
create index if not exists idx_payments_member on public.payments(member_id);
create index if not exists idx_attendance_date on public.attendance(attendance_date desc);
create index if not exists idx_notifications_member on public.notifications(recipient_member_id, is_read);

-- -----------------------------------------------------------------------------
-- 3. UPDATED_AT TRIGGER
-- -----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare tbl text;
begin
  foreach tbl in array array[
    'profiles', 'trainers', 'members', 'membership_plans', 'memberships',
    'payments', 'exercises', 'workout_plans', 'diet_plans', 'gym_settings'
  ] loop
    execute format('drop trigger if exists trg_%I_updated on public.%I', tbl, tbl);
    execute format('create trigger trg_%I_updated before update on public.%I for each row execute function public.handle_updated_at()', tbl, tbl);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- 4. SECURITY HELPER FUNCTIONS (SECURITY DEFINER)
-- -----------------------------------------------------------------------------
create or replace function public.current_user_role()
returns user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin' and is_active = true
  );
$$;

create or replace function public.current_trainer_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.trainers where profile_id = auth.uid() and is_active = true;
$$;

create or replace function public.current_member_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.members where profile_id = auth.uid();
$$;

-- Auto-create profile + member record on new signup (safe default role = member)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_code text;
begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'phone',
    'member' -- ALWAYS force member on public self-signup; promote Admin/Trainer manually in SQL!
  )
  on conflict (id) do nothing;

  v_code := 'RBSS-' || to_char(now(), 'YYYY') || '-' || lpad((floor(random() * 9000 + 1000))::text, 4, '0');

  insert into public.members (profile_id, member_code, full_name, email, phone)
  values (
    new.id,
    v_code,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    coalesce(new.raw_user_meta_data->>'phone', '')
  )
  on conflict (email) do update set profile_id = excluded.profile_id;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 5. ATOMIC PAYMENT APPROVAL FUNCTION (ADMIN ONLY)
-- -----------------------------------------------------------------------------
create or replace function public.approve_payment_and_activate_membership(p_payment_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_payment public.payments%rowtype;
  v_plan public.membership_plans%rowtype;
  v_latest_expiry date;
  v_start date;
  v_expiry date;
  v_membership_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only Admin can approve payments';
  end if;

  select * into v_payment from public.payments where id = p_payment_id for update;
  if not found then
    raise exception 'Payment not found';
  end if;
  if v_payment.status <> 'pending' then
    raise exception 'Payment is already %', v_payment.status;
  end if;

  select * into v_plan from public.membership_plans where id = v_payment.plan_id;
  if not found then
    raise exception 'Membership plan not found';
  end if;

  select max(expiry_date) into v_latest_expiry
  from public.memberships
  where member_id = v_payment.member_id and status = 'active' and expiry_date >= current_date;

  if v_latest_expiry is not null then
    v_start := v_latest_expiry + 1;
  else
    v_start := current_date;
  end if;

  v_expiry := v_start + (v_plan.duration_days - 1);

  insert into public.memberships (member_id, plan_id, start_date, expiry_date, status, approved_by, approved_at)
  values (v_payment.member_id, v_plan.id, v_start, v_expiry, 'active', auth.uid(), now())
  returning id into v_membership_id;

  update public.payments
  set status = 'approved', membership_id = v_membership_id, reviewed_by = auth.uid(), reviewed_at = now(), rejection_reason = null
  where id = p_payment_id;

  insert into public.notifications (recipient_member_id, title, message, category)
  values (
    v_payment.member_id,
    'Payment Approved — Membership Active',
    format('Your %s plan (₹%s, UTR: %s) is approved and active from %s to %s.', v_plan.name, v_payment.amount_inr, v_payment.utr_number, v_start, v_expiry),
    'payment'
  );

  return jsonb_build_object('membership_id', v_membership_id, 'start_date', v_start, 'expiry_date', v_expiry);
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.trainers enable row level security;
alter table public.members enable row level security;
alter table public.membership_plans enable row level security;
alter table public.memberships enable row level security;
alter table public.payments enable row level security;
alter table public.attendance enable row level security;
alter table public.exercises enable row level security;
alter table public.workout_plans enable row level security;
alter table public.diet_plans enable row level security;
alter table public.notifications enable row level security;
alter table public.gym_settings enable row level security;

-- profiles
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
create policy "profiles_admin_all" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- trainers
create policy "trainers_select_authenticated" on public.trainers
  for select using (auth.role() = 'authenticated');
create policy "trainers_admin_write" on public.trainers
  for all using (public.is_admin()) with check (public.is_admin());

-- members
create policy "members_select_policy" on public.members
  for select using (
    public.is_admin()
    or profile_id = auth.uid()
    or assigned_trainer_id = public.current_trainer_id()
  );
create policy "members_update_own" on public.members
  for update using (profile_id = auth.uid())
  with check (profile_id = auth.uid());
create policy "members_admin_all" on public.members
  for all using (public.is_admin()) with check (public.is_admin());

-- membership_plans (public read for login/signup preview, admin write)
create policy "plans_select_all" on public.membership_plans
  for select using (true);
create policy "plans_admin_write" on public.membership_plans
  for all using (public.is_admin()) with check (public.is_admin());

-- memberships
create policy "memberships_select_policy" on public.memberships
  for select using (
    public.is_admin()
    or member_id = public.current_member_id()
    or exists (
      select 1 from public.members m
      where m.id = memberships.member_id and m.assigned_trainer_id = public.current_trainer_id()
    )
  );
create policy "memberships_admin_all" on public.memberships
  for all using (public.is_admin()) with check (public.is_admin());

-- payments (members can only insert PENDING for themselves; only ADMIN can approve/update)
create policy "payments_select_own_or_admin" on public.payments
  for select using (public.is_admin() or member_id = public.current_member_id());
create policy "payments_member_insert_pending" on public.payments
  for insert with check (member_id = public.current_member_id() and status = 'pending');
create policy "payments_admin_update_delete" on public.payments
  for update using (public.is_admin()) with check (public.is_admin());
create policy "payments_admin_delete" on public.payments
  for delete using (public.is_admin());

-- attendance
create policy "attendance_select_policy" on public.attendance
  for select using (
    public.is_admin()
    or member_id = public.current_member_id()
    or exists (
      select 1 from public.members m
      where m.id = attendance.member_id and m.assigned_trainer_id = public.current_trainer_id()
    )
  );
create policy "attendance_insert_admin_or_trainer" on public.attendance
  for insert with check (
    public.is_admin()
    or exists (
      select 1 from public.members m
      where m.id = attendance.member_id and m.assigned_trainer_id = public.current_trainer_id()
    )
  );
create policy "attendance_admin_delete" on public.attendance
  for delete using (public.is_admin());

-- exercises
create policy "exercises_select_auth" on public.exercises
  for select using (auth.role() = 'authenticated');
create policy "exercises_write_admin_or_trainer" on public.exercises
  for all using (public.is_admin() or public.current_trainer_id() is not null)
  with check (public.is_admin() or public.current_trainer_id() is not null);

-- workout_plans
create policy "workouts_select_policy" on public.workout_plans
  for select using (
    public.is_admin()
    or member_id = public.current_member_id()
    or trainer_id = public.current_trainer_id()
  );
create policy "workouts_write_admin_or_trainer" on public.workout_plans
  for all using (
    public.is_admin()
    or trainer_id = public.current_trainer_id()
  )
  with check (
    public.is_admin()
    or trainer_id = public.current_trainer_id()
  );

-- diet_plans
create policy "diets_select_policy" on public.diet_plans
  for select using (
    public.is_admin()
    or member_id = public.current_member_id()
    or trainer_id = public.current_trainer_id()
  );
create policy "diets_write_admin_or_trainer" on public.diet_plans
  for all using (
    public.is_admin()
    or trainer_id = public.current_trainer_id()
  )
  with check (
    public.is_admin()
    or trainer_id = public.current_trainer_id()
  );

-- notifications
create policy "notifications_select_own" on public.notifications
  for select using (
    public.is_admin()
    or recipient_profile_id = auth.uid()
    or recipient_member_id = public.current_member_id()
  );
create policy "notifications_update_read_own" on public.notifications
  for update using (recipient_profile_id = auth.uid() or recipient_member_id = public.current_member_id())
  with check (recipient_profile_id = auth.uid() or recipient_member_id = public.current_member_id());
create policy "notifications_admin_insert" on public.notifications
  for insert with check (public.is_admin() or public.current_trainer_id() is not null);

-- gym_settings (public read for login/contact info, admin write)
create policy "gym_settings_select_all" on public.gym_settings
  for select using (true);
create policy "gym_settings_admin_update" on public.gym_settings
  for update using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 7. STORAGE BUCKETS & POLICIES
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('gym-assets', 'gym-assets', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

-- gym-assets: public read, admin write
create policy "gym_assets_public_read" on storage.objects
  for select using (bucket_id = 'gym-assets');
create policy "gym_assets_admin_write" on storage.objects
  for insert with check (bucket_id = 'gym-assets' and public.is_admin());
create policy "gym_assets_admin_update" on storage.objects
  for update using (bucket_id = 'gym-assets' and public.is_admin());

-- payment-proofs: private! Members upload under their auth uid folder; only owner or admin can view
create policy "payment_proofs_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'payment-proofs'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
create policy "payment_proofs_select_own_or_admin" on storage.objects
  for select using (
    bucket_id = 'payment-proofs'
    and (public.is_admin() or auth.uid()::text = (storage.foldername(name))[1])
  );
