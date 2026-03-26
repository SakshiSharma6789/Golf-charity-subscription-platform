-- Golf Charity Subscription Platform — initial schema + RLS (Digital Heroes PRD)

create extension if not exists "pgcrypto";

-- Charities shown on homepage / directory
create table if not exists public.charities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  image_url text,
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

-- One row per auth user; charity + role
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'subscriber' check (role in ('subscriber', 'admin')),
  charity_id uuid references public.charities (id),
  charity_pct integer not null default 10 check (charity_pct >= 10 and charity_pct <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  plan text check (plan in ('monthly', 'yearly')),
  status text not null default 'inactive',
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists subscriptions_user_id_idx on public.subscriptions (user_id);

-- Rolling score history (app enforces latest 5 per user)
create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  score integer not null check (score >= 1 and score <= 45),
  score_date date not null,
  created_at timestamptz not null default now()
);

create index if not exists scores_user_score_date_idx on public.scores (user_id, score_date desc);

-- Monthly draw (simulation rows may have published_at null; one published draw per month)
create table if not exists public.draws (
  id uuid primary key default gen_random_uuid(),
  period_month text not null,
  logic_mode text not null check (logic_mode in ('random', 'algorithmic')),
  drawn_numbers integer[] not null check (array_length(drawn_numbers, 1) = 5),
  pool_total_cents bigint not null default 0,
  tier5_pool_cents bigint not null default 0,
  tier4_pool_cents bigint not null default 0,
  tier3_pool_cents bigint not null default 0,
  jackpot_carry_in_cents bigint not null default 0,
  jackpot_carry_out_cents bigint not null default 0,
  is_simulation boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists draws_one_published_per_month
  on public.draws (period_month)
  where is_simulation = false and published_at is not null;

create table if not exists public.draw_results (
  id uuid primary key default gen_random_uuid(),
  draw_id uuid not null references public.draws (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  match_count integer not null check (match_count between 0 and 5),
  prize_tier text check (prize_tier in ('5', '4', '3', 'none')),
  prize_cents bigint not null default 0,
  proof_path text,
  verification_status text not null default 'pending' check (
    verification_status in ('pending', 'approved', 'rejected')
  ),
  payout_status text not null default 'pending' check (payout_status in ('pending', 'paid')),
  created_at timestamptz not null default now(),
  unique (draw_id, user_id)
);

alter table public.charities enable row level security;
alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.scores enable row level security;
alter table public.draws enable row level security;
alter table public.draw_results enable row level security;

-- Charities: public read
drop policy if exists "charities_select_all" on public.charities;
create policy "charities_select_all" on public.charities for select using (true);

-- Profiles: users manage own row
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

-- Subscriptions: own rows
drop policy if exists "subscriptions_select_own" on public.subscriptions;
create policy "subscriptions_select_own" on public.subscriptions for select using (auth.uid() = user_id);

-- Scores: own rows
drop policy if exists "scores_select_own" on public.scores;
create policy "scores_select_own" on public.scores for select using (auth.uid() = user_id);
drop policy if exists "scores_insert_own" on public.scores;
create policy "scores_insert_own" on public.scores for insert with check (auth.uid() = user_id);
drop policy if exists "scores_update_own" on public.scores;
create policy "scores_update_own" on public.scores for update using (auth.uid() = user_id);
drop policy if exists "scores_delete_own" on public.scores;
create policy "scores_delete_own" on public.scores for delete using (auth.uid() = user_id);

-- Draws: authenticated users can read published (non-simulation) draws
drop policy if exists "draws_select_published" on public.draws;
create policy "draws_select_published" on public.draws
  for select using (
    auth.role() = 'authenticated'
    and is_simulation = false
    and published_at is not null
  );

-- Results: users see their own
drop policy if exists "draw_results_select_own" on public.draw_results;
create policy "draw_results_select_own" on public.draw_results for select using (auth.uid() = user_id);

drop policy if exists "draw_results_update_own" on public.draw_results;
create policy "draw_results_update_own" on public.draw_results for update using (auth.uid() = user_id);

-- Seed demo charities (replace in production)
insert into public.charities (id, name, description, image_url, featured)
values
  (
    'a0000001-0000-4000-8000-000000000001',
    'Fairway Futures Youth',
    'Funding junior golf access and equipment for students who need a boost.',
    'https://images.unsplash.com/photo-1535131749006-b7f58c99034b?w=400&h=400&fit=crop',
    true
  ),
  (
    'a0000002-0000-4000-8000-000000000002',
    'Greenspace Community Trust',
    'Turning unused land into neighborhood green corridors and learning gardens.',
    'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=400&h=400&fit=crop',
    false
  ),
  (
    'a0000003-0000-4000-8000-000000000003',
    'Quiet Harbor Health Relief',
    'Direct support for local families facing medical bills and travel costs.',
    'https://images.unsplash.com/photo-1576091160399-112ba8d25d1f?w=400&h=400&fit=crop',
    false
  )
on conflict (id) do nothing;

-- Winner proof uploads (private bucket; path convention: {user_id}/{draw_id}.png)
insert into storage.buckets (id, name, public)
values ('winner-proofs', 'winner-proofs', false)
on conflict (id) do nothing;

drop policy if exists "winner_proofs_insert_own" on storage.objects;
create policy "winner_proofs_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'winner-proofs'
    and auth.uid()::text = split_part(name, '/', 1)
  );

drop policy if exists "winner_proofs_select_own" on storage.objects;
create policy "winner_proofs_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'winner-proofs'
    and auth.uid()::text = split_part(name, '/', 1)
  );

comment on table public.draws is 'Monthly draw numbers and pool split. Use service role for admin CRUD / simulation.';
