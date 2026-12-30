-- ============================================================================
-- SmartSpend AI - Migration 002: Universal Commerce & Decision Intelligence
-- File: supabase/migrations/20261230000002_universal_commerce.sql
--
-- IMPORTANT:
-- - This is an ADDITIVE migration. Do NOT re-run or delete migration 001.
-- - Safe to run multiple times (idempotent DDL).
-- - Extends categories beyond groceries to universal shopping & expense types.
-- - Adds fields for universal shopping lists, recurring purchases, confirmed
--   savings vs potential savings, and avoided unnecessary purchases.
-- ============================================================================

-- 1. Set default currency to INR for new profiles (existing profiles untouched)
alter table public.ss_profiles
  alter column currency set default 'INR';

-- 2. Expand allowed categories on ss_budgets
alter table public.ss_budgets
  drop constraint if exists ss_budgets_category_check;

alter table public.ss_budgets
  add constraint ss_budgets_category_check check (
    category in (
      'Food', 'Groceries', 'Mobiles', 'Laptops', 'Electronics', 'Headphones',
      'Fashion', 'Footwear', 'Beauty', 'Medicines', 'Health', 'Healthcare',
      'Furniture', 'Home Appliances', 'Kitchen', 'Books', 'Stationery', 'Education',
      'Toys', 'Baby Products', 'Sports', 'Auto Accessories', 'Travel Accessories',
      'Travel', 'Utilities', 'Entertainment', 'Subscriptions', 'Household',
      'Transport', 'Transportation', 'Shopping', 'Dining', 'Others', 'Savings'
    )
  );

-- 3. Expand allowed categories on ss_expenses
alter table public.ss_expenses
  drop constraint if exists ss_expenses_category_check;

alter table public.ss_expenses
  add constraint ss_expenses_category_check check (
    category in (
      'Food', 'Groceries', 'Mobiles', 'Laptops', 'Electronics', 'Headphones',
      'Fashion', 'Footwear', 'Beauty', 'Medicines', 'Health', 'Healthcare',
      'Furniture', 'Home Appliances', 'Kitchen', 'Books', 'Stationery', 'Education',
      'Toys', 'Baby Products', 'Sports', 'Auto Accessories', 'Travel Accessories',
      'Travel', 'Utilities', 'Entertainment', 'Subscriptions', 'Household',
      'Transport', 'Transportation', 'Shopping', 'Dining', 'Others', 'Savings'
    )
  );

-- Add optional column to distinguish confirmed vs unconfirmed savings
alter table public.ss_expenses
  add column if not exists savings_confirmed boolean not null default false;

-- 4. Expand ss_shopping_items for Universal Products
alter table public.ss_shopping_items
  drop constraint if exists ss_shopping_items_category_check;

alter table public.ss_shopping_items
  add constraint ss_shopping_items_category_check check (
    category in (
      'Food', 'Groceries', 'Mobiles', 'Laptops', 'Electronics', 'Headphones',
      'Fashion', 'Footwear', 'Beauty', 'Medicines', 'Health', 'Healthcare',
      'Furniture', 'Home Appliances', 'Kitchen', 'Books', 'Stationery', 'Education',
      'Toys', 'Baby Products', 'Sports', 'Auto Accessories', 'Travel Accessories',
      'Travel', 'Utilities', 'Entertainment', 'Subscriptions', 'Household',
      'Transport', 'Transportation', 'Shopping', 'Dining', 'Others', 'Savings'
    )
  );

alter table public.ss_shopping_items
  add column if not exists brand_model text,
  add column if not exists need_or_want text not null default 'Need'
    check (need_or_want in ('Need', 'Want')),
  add column if not exists planned_purchase_date date,
  add column if not exists product_url text,
  add column if not exists is_recurring boolean not null default false,
  add column if not exists actual_paid_price numeric(12, 2)
    check (actual_paid_price is null or actual_paid_price >= 0),
  add column if not exists confirmed_savings numeric(12, 2) not null default 0.00
    check (confirmed_savings >= 0);

create index if not exists ss_shopping_items_user_planned_date_idx
  on public.ss_shopping_items (user_id, planned_purchase_date asc);

-- 5. New Table: Avoided Unnecessary Purchases (Decision Intelligence Wins)
create table if not exists public.ss_avoided_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_name text not null check (char_length(trim(product_name)) between 1 and 180),
  category text not null default 'Others',
  estimated_amount numeric(12, 2) not null check (estimated_amount > 0),
  reason text,
  avoided_at date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists ss_avoided_purchases_user_date_idx
  on public.ss_avoided_purchases (user_id, avoided_at desc);

alter table public.ss_avoided_purchases enable row level security;

revoke all on table public.ss_avoided_purchases from anon;
grant select, insert, update, delete on table public.ss_avoided_purchases to authenticated;

drop policy if exists "ss_avoided_purchases_select_own" on public.ss_avoided_purchases;
create policy "ss_avoided_purchases_select_own" on public.ss_avoided_purchases
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "ss_avoided_purchases_insert_own" on public.ss_avoided_purchases;
create policy "ss_avoided_purchases_insert_own" on public.ss_avoided_purchases
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "ss_avoided_purchases_update_own" on public.ss_avoided_purchases;
create policy "ss_avoided_purchases_update_own" on public.ss_avoided_purchases
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "ss_avoided_purchases_delete_own" on public.ss_avoided_purchases;
create policy "ss_avoided_purchases_delete_own" on public.ss_avoided_purchases
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Add new table to Realtime publication safely
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'ss_avoided_purchases'
  ) then
    alter publication supabase_realtime add table public.ss_avoided_purchases;
  end if;
end;
$$;
