-- ============================================================================
-- SmartSpend AI - Migration 003: Fully Dynamic Universal Catalogue & Images
-- File: supabase/migrations/20261230000003_dynamic_universal_catalog.sql
--
-- IMPORTANT:
-- - INCREMENTAL migration. Do NOT overwrite or re-run migrations 001 or 002.
-- - Removes fixed category CHECK whitelists so ANY new or custom product/
--   expense category works automatically without schema changes.
-- - Adds product image URLs, galleries, dynamic attributes/variants, search
--   history, saved products, price observations, and budget decision history.
-- - Safe to re-run (idempotent DDL). Strict RLS enforced on every new table.
-- ============================================================================

-- 1. Remove restrictive category CHECK constraints so ANY category is allowed
alter table public.ss_budgets
  drop constraint if exists ss_budgets_category_check;

alter table public.ss_budgets
  add constraint ss_budgets_category_not_empty
  check (char_length(trim(category)) between 1 and 80);

alter table public.ss_expenses
  drop constraint if exists ss_expenses_category_check;

alter table public.ss_expenses
  add constraint ss_expenses_category_not_empty
  check (char_length(trim(category)) between 1 and 80);

alter table public.ss_shopping_items
  drop constraint if exists ss_shopping_items_category_check;

alter table public.ss_shopping_items
  add constraint ss_shopping_items_category_not_empty
  check (char_length(trim(category)) between 1 and 80);

-- 2. Extend shopping items & expenses with product image & flexible metadata
alter table public.ss_shopping_items
  add column if not exists image_url text,
  add column if not exists images jsonb not null default '[]'::jsonb,
  add column if not exists brand text,
  add column if not exists model text,
  add column if not exists attributes jsonb not null default '{}'::jsonb,
  add column if not exists variants jsonb not null default '[]'::jsonb,
  add column if not exists data_provider text,
  add column if not exists verification_status text not null default 'manual'
    check (verification_status in ('verified', 'demo', 'manual', 'unverified'));

alter table public.ss_expenses
  add column if not exists product_image_url text,
  add column if not exists product_url text,
  add column if not exists data_provider text;

-- 3. Saved Products (Wishlist / Tracked Catalogue Items)
create table if not exists public.ss_saved_products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  external_id text,
  title text not null check (char_length(trim(title)) between 1 and 240),
  brand text,
  model text,
  category text not null default 'General',
  subcategory text,
  image_url text,
  images jsonb not null default '[]'::jsonb,
  price numeric(12, 2) check (price is null or price >= 0),
  currency text not null default 'INR',
  store_name text,
  product_url text,
  attributes jsonb not null default '{}'::jsonb,
  provider text not null default 'manual',
  verification_status text not null default 'unverified'
    check (verification_status in ('verified', 'demo', 'manual', 'unverified')),
  saved_at timestamptz not null default now()
);

create index if not exists ss_saved_products_user_saved_idx
  on public.ss_saved_products (user_id, saved_at desc);

-- 4. Universal Search History
create table if not exists public.ss_search_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  query text not null check (char_length(trim(query)) between 1 and 200),
  category_filter text,
  result_count integer not null default 0 check (result_count >= 0),
  provider_mode text not null default 'unconfigured'
    check (provider_mode in ('live', 'demo', 'unconfigured')),
  searched_at timestamptz not null default now()
);

create index if not exists ss_search_history_user_time_idx
  on public.ss_search_history (user_id, searched_at desc);

-- 5. Verified / Manual Price Observations (tracks historical price checks)
create table if not exists public.ss_price_observations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_key text not null check (char_length(trim(product_key)) between 1 and 200),
  product_title text not null,
  image_url text,
  store_name text not null,
  price numeric(12, 2) not null check (price >= 0),
  currency text not null default 'INR',
  product_url text,
  provider text not null default 'manual',
  verification_status text not null default 'manual'
    check (verification_status in ('verified', 'demo', 'manual', 'unverified')),
  observed_at timestamptz not null default now()
);

create index if not exists ss_price_observations_user_key_idx
  on public.ss_price_observations (user_id, product_key, observed_at desc);

-- 6. Purchase Decision History (tracks AI & score verdicts)
create table if not exists public.ss_budget_decisions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_title text not null,
  product_image_url text,
  category text,
  price numeric(12, 2) check (price is null or price >= 0),
  currency text not null default 'INR',
  decision_score integer check (decision_score is null or decision_score between 0 and 100),
  verdict text not null check (verdict in ('BUY NOW', 'CONSIDER', 'WAIT', 'INCOMPLETE')),
  rationale text,
  source text not null default 'local-engine',
  decided_at timestamptz not null default now()
);

create index if not exists ss_budget_decisions_user_time_idx
  on public.ss_budget_decisions (user_id, decided_at desc);

-- 7. Strict RLS on all new tables
alter table public.ss_saved_products enable row level security;
alter table public.ss_search_history enable row level security;
alter table public.ss_price_observations enable row level security;
alter table public.ss_budget_decisions enable row level security;

revoke all on table
  public.ss_saved_products,
  public.ss_search_history,
  public.ss_price_observations,
  public.ss_budget_decisions
from anon;

grant select, insert, update, delete on table
  public.ss_saved_products,
  public.ss_search_history,
  public.ss_price_observations,
  public.ss_budget_decisions
to authenticated;

-- ss_saved_products policies
drop policy if exists "ss_saved_products_select_own" on public.ss_saved_products;
create policy "ss_saved_products_select_own" on public.ss_saved_products
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "ss_saved_products_insert_own" on public.ss_saved_products;
create policy "ss_saved_products_insert_own" on public.ss_saved_products
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "ss_saved_products_update_own" on public.ss_saved_products;
create policy "ss_saved_products_update_own" on public.ss_saved_products
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "ss_saved_products_delete_own" on public.ss_saved_products;
create policy "ss_saved_products_delete_own" on public.ss_saved_products
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ss_search_history policies
drop policy if exists "ss_search_history_select_own" on public.ss_search_history;
create policy "ss_search_history_select_own" on public.ss_search_history
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "ss_search_history_insert_own" on public.ss_search_history;
create policy "ss_search_history_insert_own" on public.ss_search_history
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "ss_search_history_delete_own" on public.ss_search_history;
create policy "ss_search_history_delete_own" on public.ss_search_history
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ss_price_observations policies
drop policy if exists "ss_price_observations_select_own" on public.ss_price_observations;
create policy "ss_price_observations_select_own" on public.ss_price_observations
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "ss_price_observations_insert_own" on public.ss_price_observations;
create policy "ss_price_observations_insert_own" on public.ss_price_observations
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "ss_price_observations_delete_own" on public.ss_price_observations;
create policy "ss_price_observations_delete_own" on public.ss_price_observations
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ss_budget_decisions policies
drop policy if exists "ss_budget_decisions_select_own" on public.ss_budget_decisions;
create policy "ss_budget_decisions_select_own" on public.ss_budget_decisions
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "ss_budget_decisions_insert_own" on public.ss_budget_decisions;
create policy "ss_budget_decisions_insert_own" on public.ss_budget_decisions
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "ss_budget_decisions_delete_own" on public.ss_budget_decisions;
create policy "ss_budget_decisions_delete_own" on public.ss_budget_decisions
  for delete to authenticated using ((select auth.uid()) = user_id);
