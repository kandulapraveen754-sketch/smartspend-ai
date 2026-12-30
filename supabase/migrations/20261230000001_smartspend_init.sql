-- ============================================================================
-- SmartSpend AI - Intelligent Family Spending Assistant
-- Migration: 20261230000001_smartspend_init.sql
-- Target: Supabase (PostgreSQL 15+ / 17)
--
-- Notes:
-- - All tables are namespaced with `ss_` to stay isolated from unrelated tables.
-- - Safe to re-run (idempotent table, index, trigger, policy, and Realtime DDL).
-- - Strict Row-Level Security (RLS) enforced on every table using `TO authenticated`
--   and `(select auth.uid())` ownership checks (no `anon` table access).
-- - Run this in Supabase Dashboard -> SQL Editor (do NOT expose service_role).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Shared Trigger Function: Keep `updated_at` current (SECURITY INVOKER)
-- ----------------------------------------------------------------------------
create or replace function public.ss_set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Family User Profiles
-- ----------------------------------------------------------------------------
create table if not exists public.ss_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  household_name text not null default 'My Family' check (char_length(trim(household_name)) between 1 and 120),
  household_size integer not null default 4 check (household_size between 1 and 20),
  monthly_income numeric(12, 2) not null default 6000.00 check (monthly_income >= 0),
  currency text not null default 'USD' check (currency in ('USD', 'INR', 'EUR', 'GBP')),
  role_label text not null default 'Family Admin' check (
    role_label in ('Parent', 'Professional', 'Student', 'Family Admin')
  ),
  family_members jsonb not null default '["Parent", "Partner"]'::jsonb check (
    jsonb_typeof(family_members) = 'array'
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_ss_profiles_updated_at on public.ss_profiles;
create trigger trg_ss_profiles_updated_at
  before update on public.ss_profiles
  for each row execute function public.ss_set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Monthly Category Budget Allocations
-- ----------------------------------------------------------------------------
create table if not exists public.ss_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  month text not null check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  category text not null check (
    category in (
      'Groceries', 'Utilities', 'Dining', 'Transport', 'Education',
      'Healthcare', 'Entertainment', 'Household', 'Shopping', 'Savings'
    )
  ),
  allocated_amount numeric(12, 2) not null default 0.00 check (allocated_amount >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ss_budgets_user_month_category_key unique (user_id, month, category)
);

create index if not exists ss_budgets_user_month_idx
  on public.ss_budgets (user_id, month);

drop trigger if exists trg_ss_budgets_updated_at on public.ss_budgets;
create trigger trg_ss_budgets_updated_at
  before update on public.ss_budgets
  for each row execute function public.ss_set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Expense Ledger
-- ----------------------------------------------------------------------------
create table if not exists public.ss_expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 180),
  category text not null check (
    category in (
      'Groceries', 'Utilities', 'Dining', 'Transport', 'Education',
      'Healthcare', 'Entertainment', 'Household', 'Shopping', 'Savings'
    )
  ),
  amount numeric(12, 2) not null check (amount > 0),
  spent_at date not null default current_date,
  merchant text not null default 'General',
  payment_method text not null default 'Card' check (
    payment_method in ('Card', 'UPI', 'Cash', 'Bank Transfer', 'Auto-Debit')
  ),
  family_member text not null default 'Family',
  is_recurring boolean not null default false,
  saved_amount numeric(12, 2) not null default 0.00 check (saved_amount >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ss_expenses_user_spent_at_idx
  on public.ss_expenses (user_id, spent_at desc);

create index if not exists ss_expenses_user_category_idx
  on public.ss_expenses (user_id, category);

drop trigger if exists trg_ss_expenses_updated_at on public.ss_expenses;
create trigger trg_ss_expenses_updated_at
  before update on public.ss_expenses
  for each row execute function public.ss_set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Realtime Shopping List Items
-- ----------------------------------------------------------------------------
create table if not exists public.ss_shopping_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 180),
  category text not null check (
    category in (
      'Groceries', 'Utilities', 'Dining', 'Transport', 'Education',
      'Healthcare', 'Entertainment', 'Household', 'Shopping', 'Savings'
    )
  ),
  quantity numeric(10, 2) not null default 1.00 check (quantity > 0),
  unit text not null default 'pack',
  estimated_unit_price numeric(12, 2) not null default 0.00 check (estimated_unit_price >= 0),
  preferred_retailer text not null default 'Best Value',
  priority text not null default 'Planned' check (
    priority in ('Essential', 'Planned', 'Optional')
  ),
  purchased boolean not null default false,
  added_by text not null default 'Family',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ss_shopping_items_user_created_idx
  on public.ss_shopping_items (user_id, created_at desc);

create index if not exists ss_shopping_items_user_purchased_idx
  on public.ss_shopping_items (user_id, purchased);

drop trigger if exists trg_ss_shopping_items_updated_at on public.ss_shopping_items;
create trigger trg_ss_shopping_items_updated_at
  before update on public.ss_shopping_items
  for each row execute function public.ss_set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Family Savings Goals
-- ----------------------------------------------------------------------------
create table if not exists public.ss_savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 140),
  target_amount numeric(12, 2) not null check (target_amount > 0),
  current_amount numeric(12, 2) not null default 0.00 check (current_amount >= 0),
  target_date date not null,
  category text not null default 'Emergency' check (
    category in ('Emergency', 'Travel', 'Education', 'Home', 'Tech', 'Health')
  ),
  monthly_contribution numeric(12, 2) not null default 0.00 check (monthly_contribution >= 0),
  color text not null default '#059669' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ss_savings_goals_user_target_date_idx
  on public.ss_savings_goals (user_id, target_date asc);

drop trigger if exists trg_ss_savings_goals_updated_at on public.ss_savings_goals;
create trigger trg_ss_savings_goals_updated_at
  before update on public.ss_savings_goals
  for each row execute function public.ss_set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Price Watch Alerts
-- ----------------------------------------------------------------------------
create table if not exists public.ss_price_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_name text not null check (char_length(trim(product_name)) between 1 and 180),
  target_price numeric(12, 2) not null check (target_price >= 0),
  current_best_price numeric(12, 2) not null check (current_best_price >= 0),
  retailer text not null default 'Best Value',
  created_at timestamptz not null default now()
);

create index if not exists ss_price_alerts_user_created_idx
  on public.ss_price_alerts (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 7. AI Conversations
-- ----------------------------------------------------------------------------
create table if not exists public.ss_ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ss_ai_conversations_user_updated_idx
  on public.ss_ai_conversations (user_id, updated_at desc);

drop trigger if exists trg_ss_ai_conversations_updated_at on public.ss_ai_conversations;
create trigger trg_ss_ai_conversations_updated_at
  before update on public.ss_ai_conversations
  for each row execute function public.ss_set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. AI Messages
-- ----------------------------------------------------------------------------
create table if not exists public.ss_ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ss_ai_conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(trim(content)) >= 1),
  source text check (source is null or source in ('gemini-edge', 'local-engine')),
  model text,
  created_at timestamptz not null default now()
);

create index if not exists ss_ai_messages_conv_created_idx
  on public.ss_ai_messages (conversation_id, created_at asc);

create index if not exists ss_ai_messages_user_idx
  on public.ss_ai_messages (user_id);

-- ============================================================================
-- Row-Level Security (RLS) & Least-Privilege Data API Grants
-- ============================================================================

alter table public.ss_profiles enable row level security;
alter table public.ss_budgets enable row level security;
alter table public.ss_expenses enable row level security;
alter table public.ss_shopping_items enable row level security;
alter table public.ss_savings_goals enable row level security;
alter table public.ss_price_alerts enable row level security;
alter table public.ss_ai_conversations enable row level security;
alter table public.ss_ai_messages enable row level security;

-- Revoke anonymous access; grant CRUD strictly to authenticated users (RLS filters rows)
revoke all on table
  public.ss_profiles,
  public.ss_budgets,
  public.ss_expenses,
  public.ss_shopping_items,
  public.ss_savings_goals,
  public.ss_price_alerts,
  public.ss_ai_conversations,
  public.ss_ai_messages
from anon;

grant select, insert, update, delete on table
  public.ss_profiles,
  public.ss_budgets,
  public.ss_expenses,
  public.ss_shopping_items,
  public.ss_savings_goals,
  public.ss_price_alerts,
  public.ss_ai_conversations,
  public.ss_ai_messages
to authenticated;

-- ss_profiles policies (owner matches `id`)
drop policy if exists "ss_profiles_select_own" on public.ss_profiles;
create policy "ss_profiles_select_own" on public.ss_profiles
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "ss_profiles_insert_own" on public.ss_profiles;
create policy "ss_profiles_insert_own" on public.ss_profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "ss_profiles_update_own" on public.ss_profiles;
create policy "ss_profiles_update_own" on public.ss_profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "ss_profiles_delete_own" on public.ss_profiles;
create policy "ss_profiles_delete_own" on public.ss_profiles
  for delete to authenticated
  using ((select auth.uid()) = id);

-- ss_budgets policies
drop policy if exists "ss_budgets_select_own" on public.ss_budgets;
create policy "ss_budgets_select_own" on public.ss_budgets
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "ss_budgets_insert_own" on public.ss_budgets;
create policy "ss_budgets_insert_own" on public.ss_budgets
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "ss_budgets_update_own" on public.ss_budgets;
create policy "ss_budgets_update_own" on public.ss_budgets
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "ss_budgets_delete_own" on public.ss_budgets;
create policy "ss_budgets_delete_own" on public.ss_budgets
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ss_expenses policies
drop policy if exists "ss_expenses_select_own" on public.ss_expenses;
create policy "ss_expenses_select_own" on public.ss_expenses
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "ss_expenses_insert_own" on public.ss_expenses;
create policy "ss_expenses_insert_own" on public.ss_expenses
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "ss_expenses_update_own" on public.ss_expenses;
create policy "ss_expenses_update_own" on public.ss_expenses
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "ss_expenses_delete_own" on public.ss_expenses;
create policy "ss_expenses_delete_own" on public.ss_expenses
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ss_shopping_items policies
drop policy if exists "ss_shopping_items_select_own" on public.ss_shopping_items;
create policy "ss_shopping_items_select_own" on public.ss_shopping_items
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "ss_shopping_items_insert_own" on public.ss_shopping_items;
create policy "ss_shopping_items_insert_own" on public.ss_shopping_items
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "ss_shopping_items_update_own" on public.ss_shopping_items;
create policy "ss_shopping_items_update_own" on public.ss_shopping_items
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "ss_shopping_items_delete_own" on public.ss_shopping_items;
create policy "ss_shopping_items_delete_own" on public.ss_shopping_items
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ss_savings_goals policies
drop policy if exists "ss_savings_goals_select_own" on public.ss_savings_goals;
create policy "ss_savings_goals_select_own" on public.ss_savings_goals
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "ss_savings_goals_insert_own" on public.ss_savings_goals;
create policy "ss_savings_goals_insert_own" on public.ss_savings_goals
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "ss_savings_goals_update_own" on public.ss_savings_goals;
create policy "ss_savings_goals_update_own" on public.ss_savings_goals
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "ss_savings_goals_delete_own" on public.ss_savings_goals;
create policy "ss_savings_goals_delete_own" on public.ss_savings_goals
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ss_price_alerts policies
drop policy if exists "ss_price_alerts_select_own" on public.ss_price_alerts;
create policy "ss_price_alerts_select_own" on public.ss_price_alerts
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "ss_price_alerts_insert_own" on public.ss_price_alerts;
create policy "ss_price_alerts_insert_own" on public.ss_price_alerts
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "ss_price_alerts_update_own" on public.ss_price_alerts;
create policy "ss_price_alerts_update_own" on public.ss_price_alerts
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "ss_price_alerts_delete_own" on public.ss_price_alerts;
create policy "ss_price_alerts_delete_own" on public.ss_price_alerts
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ss_ai_conversations policies
drop policy if exists "ss_ai_conversations_select_own" on public.ss_ai_conversations;
create policy "ss_ai_conversations_select_own" on public.ss_ai_conversations
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "ss_ai_conversations_insert_own" on public.ss_ai_conversations;
create policy "ss_ai_conversations_insert_own" on public.ss_ai_conversations
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "ss_ai_conversations_update_own" on public.ss_ai_conversations;
create policy "ss_ai_conversations_update_own" on public.ss_ai_conversations
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "ss_ai_conversations_delete_own" on public.ss_ai_conversations;
create policy "ss_ai_conversations_delete_own" on public.ss_ai_conversations
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ss_ai_messages policies (also enforces parent conversation ownership)
drop policy if exists "ss_ai_messages_select_own" on public.ss_ai_messages;
create policy "ss_ai_messages_select_own" on public.ss_ai_messages
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "ss_ai_messages_insert_own" on public.ss_ai_messages;
create policy "ss_ai_messages_insert_own" on public.ss_ai_messages
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.ss_ai_conversations c
      where c.id = conversation_id
        and c.user_id = (select auth.uid())
    )
  );

drop policy if exists "ss_ai_messages_update_own" on public.ss_ai_messages;
create policy "ss_ai_messages_update_own" on public.ss_ai_messages
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.ss_ai_conversations c
      where c.id = conversation_id
        and c.user_id = (select auth.uid())
    )
  );

drop policy if exists "ss_ai_messages_delete_own" on public.ss_ai_messages;
create policy "ss_ai_messages_delete_own" on public.ss_ai_messages
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- Supabase Realtime Publication (Safe / Idempotent)
-- ============================================================================
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'ss_shopping_items'
  ) then
    alter publication supabase_realtime add table public.ss_shopping_items;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'ss_expenses'
  ) then
    alter publication supabase_realtime add table public.ss_expenses;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'ss_budgets'
  ) then
    alter publication supabase_realtime add table public.ss_budgets;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'ss_savings_goals'
  ) then
    alter publication supabase_realtime add table public.ss_savings_goals;
  end if;
end;
$$;
