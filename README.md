# SmartSpend AI – Intelligent Family Spending Assistant

Decision Intelligence web application for families, parents, working professionals, and students. Built with **React + TypeScript + Tailwind CSS v4 + Supabase (Auth, PostgreSQL RLS, Realtime, Deno Edge Functions) + Google Gemini AI (`@google/genai`)**.

## System Architecture

```text
[ React + TypeScript + Tailwind SPA ]
       │
       ├── Direct Data & Realtime (Publishable Key + User JWT)
       │        ▼
       │   [ Supabase Auth & PostgreSQL (RLS Enforced) ]
       │
       └── Authenticated AI & Pricing Requests (User JWT)
                ▼
           [ Supabase Edge Functions (Deno Runtime) ]
                ├── GEMINI_API_KEY (Server Secret) ──▶ [ Google Gemini API (@google/genai) ]
                └── Price Adapter Interface        ──▶ [ DemoPriceProvider / Future Retail APIs ]
```

## Pages Included

1. **Home (`/`)** — Landing page, Decision Intelligence overview, personas, security architecture.
2. **Login & Registration (`/auth`)** — Supabase Auth + Instant Family Demo Workspace option.
3. **Family Budget Dashboard (`/dashboard`)** — KPI strip, month selector, interactive category allocations, family member breakdown, Decision Intelligence alerts, recent transactions.
4. **Shopping List (`/shopping`)** — Realtime CRUD list, priorities, smart restock suggestions, budget progress, one-click **Log Expense** conversion.
5. **Product Price Comparison (`/compare`)** — Multi-retailer comparisons via the pluggable `PriceProvider` adapter (`DemoPriceProvider`), unit prices, best-deal badges, price watch alerts.
6. **AI Shopping Assistant (`/assistant`)** — Conversational copilot powered by Google Gemini (`@google/genai`) via the `ai-assistant` Edge Function with live budget grounding and local fallback engine.
7. **Expense Tracker (`/expenses`)** — Full transaction CRUD, search, category/month filters, sorting, recurring tags, deal savings tracking, CSV export.
8. **Savings Analytics (`/analytics`)** — Recharts suite (Budget vs Spend, Category Share, Savings Trajectory, Retailer Savings Impact) + interactive Savings Goals tracker.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set your **public** Supabase keys (never `service_role` or `GEMINI_API_KEY`):
   ```env
   VITE_SUPABASE_URL=https://gzpxyziedlvnzywxlxoq.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## Database & Security (Supabase)

- Migration file: [`supabase/migrations/20261230000001_smartspend_init.sql`](supabase/migrations/20261230000001_smartspend_init.sql)
- Tables are prefixed with `ss_` (`ss_profiles`, `ss_budgets`, `ss_expenses`, `ss_shopping_items`, `ss_savings_goals`, `ss_price_alerts`, `ss_ai_conversations`, `ss_ai_messages`) to avoid colliding with unrelated tables in a shared Supabase project.
- Row-Level Security is enabled on every table with `TO authenticated` + `(select auth.uid())` ownership checks and indexes on foreign keys / filter columns.

## Enabling Live Google Gemini AI

The `ai-assistant` Edge Function reads `GEMINI_API_KEY` solely on the server:

1. Open **Supabase Dashboard → Project Settings → Edge Functions → Secrets**.
2. Add a secret named `GEMINI_API_KEY` with your Google AI Studio API key.
3. (Optional) Add `GEMINI_MODEL` (defaults to `gemini-2.5-flash`).

Until `GEMINI_API_KEY` is configured, the UI displays a clear fallback badge and answers using the built-in spending-aware Decision Intelligence engine.
