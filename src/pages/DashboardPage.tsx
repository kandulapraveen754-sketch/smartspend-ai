import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  PiggyBank,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiCard } from '../components/ui/KpiCard';
import { FloatingCoin3D, FloatingCreditCard3D, GlowParticles, TiltCard3D } from '../components/ui/Motion3D';
import { Modal } from '../components/ui/Modal';
import { useAppData } from '../context/AppDataContext';
import {
  EXPENSE_CATEGORIES,
  formatDateShort,
  formatMoney,
  formatMonthLabel,
  getCategoryMeta,
  shiftMonthKey,
} from '../lib/format';
import { buildSpendingSnapshot, generateDecisionInsights } from '../lib/intelligence';
import type { ExpenseCategory } from '../types';

export function DashboardPage() {
  const {
    household,
    budgets,
    expenses,
    shoppingItems,
    avoidedPurchases,
    savingsGoals,
    currency,
    selectedMonth,
    setSelectedMonth,
    upsertBudget,
    hasNoRecords,
    loadSampleData,
    isDataLoading,
  } = useAppData();

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editCategory, setEditCategory] = useState<ExpenseCategory>('Electronics');
  const [editAmount, setEditAmount] = useState('15000');
  const [editNotes, setEditNotes] = useState('');

  const snapshot = useMemo(
    () =>
      buildSpendingSnapshot(
        selectedMonth,
        budgets,
        expenses,
        shoppingItems,
        household.monthlyIncome,
        avoidedPurchases
      ),
    [selectedMonth, budgets, expenses, shoppingItems, household.monthlyIncome, avoidedPurchases]
  );

  const insights = useMemo(
    () => generateDecisionInsights(snapshot, savingsGoals, currency),
    [snapshot, savingsGoals, currency]
  );

  const recentExpenses = useMemo(
    () => expenses.filter((e) => e.spentAt.startsWith(selectedMonth)).slice(0, 6),
    [expenses, selectedMonth]
  );

  const pendingItems = useMemo(
    () => shoppingItems.filter((i) => !i.purchased).slice(0, 5),
    [shoppingItems]
  );

  const openEditBudget = (category: ExpenseCategory, currentAmount = 5000, notes = '') => {
    setEditCategory(category);
    setEditAmount(String(currentAmount));
    setEditNotes(notes);
    setBudgetModalOpen(true);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(editAmount);
    if (!Number.isFinite(num) || num < 0) return;
    await upsertBudget({
      month: selectedMonth,
      category: editCategory,
      allocatedAmount: num,
      notes: editNotes.trim() || undefined,
    });
    setBudgetModalOpen(false);
  };

  // Health indicator styles are computed inline in the hero command card

  return (
    <div className="space-y-6">
      {/* Futuristic Midnight Navy 3D Command Hero */}
      <div className="ss-dark-card relative overflow-hidden p-6 text-white">
        <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-[#FF7A00]/30 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-48 w-48 rounded-full bg-[#E85D04]/30 blur-3xl" />
        <GlowParticles count={10} />

        <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-[11px] font-bold backdrop-blur-sm ${
                snapshot.budgetHealth === 'Healthy'
                  ? 'border-[#FF7A00]/40 bg-[#FF7A00]/20 text-[#86efac]'
                  : snapshot.budgetHealth === 'Watch'
                    ? 'border-amber-400/40 bg-amber-500/20 text-amber-200'
                    : 'border-rose-400/40 bg-rose-500/20 text-rose-200'
              }`}>
                <ShieldCheck className="h-3.5 w-3.5" />
                Health: {snapshot.budgetHealth}
              </span>
              <span className="rounded-full border border-[#FFB000]/30 bg-[#FFB000]/10 px-3 py-0.5 text-[11px] font-bold text-[#FFB000]">
                Decision Intelligence
              </span>
            </div>
            <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {household.householdName || 'Family Workspace'}
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Income: <strong className="text-white tabular-nums">{formatMoney(snapshot.monthlyIncome, currency)}</strong> · Safe Spend:{' '}
              <strong className="text-[#FF7A00] tabular-nums">{formatMoney(snapshot.remainingSafeSpend, currency)}</strong> · Household of {household.householdSize || 4}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center rounded-xl border border-white/15 bg-white/10 p-1 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setSelectedMonth(shiftMonthKey(selectedMonth, -1))}
                  className="rounded-lg p-1.5 text-slate-200 hover:bg-white/15"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-[125px] text-center text-xs font-bold text-white">
                  {formatMonthLabel(selectedMonth)}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedMonth(shiftMonthKey(selectedMonth, 1))}
                  className="rounded-lg p-1.5 text-slate-200 hover:bg-white/15"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => openEditBudget('Electronics', 15000)}
                className="btn-emerald-glow inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              >
                <Plus className="h-4 w-4" /> Set Budget
              </button>
            </div>
          </div>

          {/* 3D Floating Card & Coin Visual */}
          <div className="relative hidden items-center pr-4 xl:flex">
            <FloatingCoin3D symbol="₹" size="sm" className="absolute -left-8 -top-3 z-20" />
            <FloatingCreditCard3D />
            <FloatingCoin3D symbol="%" size="sm" className="absolute -bottom-3 -right-2 z-20" />
          </div>
        </div>
      </div>

      {/* Onboarding Banner for fresh Supabase accounts */}
      {hasNoRecords && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-orange-200 bg-orange-50 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-base font-bold text-[#1F1A17]">
              Load starter universal Indian family data?
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Seeds INR budgets, electronics/fashion/groceries expenses, planned laptop list & goals.
            </p>
          </div>
          <button
            type="button"
            disabled={isDataLoading}
            onClick={() => void loadSampleData()}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#1F1A17] px-4 py-2 text-sm font-semibold text-white hover:bg-[#E85D04]"
          >
            <Sparkles className="h-4 w-4 text-[#FFB000]" />
            Load Starter Data
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Monthly Income"
          value={formatMoney(snapshot.monthlyIncome, currency)}
          subtitle={`Disposable surplus: ${formatMoney(snapshot.disposableSurplus, currency)}`}
          trend="Baseline"
          trendTone="neutral"
          icon={Wallet}
          accent="blue"
        />
        <KpiCard
          label="Actual Spent"
          value={formatMoney(snapshot.totalSpent, currency)}
          subtitle={`Budget cap: ${formatMoney(snapshot.nonSavingsBudget, currency)}`}
          trend={`${snapshot.burnRatePct}% used`}
          trendTone={snapshot.burnRatePct > 95 ? 'negative' : snapshot.burnRatePct >= 78 ? 'neutral' : 'positive'}
          icon={ShoppingBag}
          accent="indigo"
        />
        <KpiCard
          label="Remaining Budget"
          value={formatMoney(snapshot.remainingSafeSpend, currency)}
          subtitle={`Planned list: ${formatMoney(snapshot.pendingListCost, currency)}`}
          trend={snapshot.remainingSafeSpend >= 0 ? 'Safe' : 'Over'}
          trendTone={snapshot.remainingSafeSpend >= 0 ? 'positive' : 'negative'}
          icon={TrendingUp}
          accent={snapshot.remainingSafeSpend >= 0 ? 'emerald' : 'rose'}
        />
        <KpiCard
          label="Confirmed Savings"
          value={formatMoney(snapshot.confirmedDealSavings + snapshot.avoidedPurchasesTotal, currency)}
          subtitle={`Discounts + ${formatMoney(snapshot.avoidedPurchasesTotal, currency)} avoided`}
          trend="Verified"
          trendTone="positive"
          icon={PiggyBank}
          accent="emerald"
        />
      </div>

      {/* Hackathon Demo Flow Shortcut */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#1F1A17] p-5 text-white sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#FFB000]">
            End-to-End Hackathon Walkthrough
          </p>
          <p className="mt-1 font-display text-base font-bold">
            Acer Nitro V 15 Laptop (₹72,990 demo) → Compare → Score → Ask AI → Track Impact
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link to="/products?q=Acer%20Nitro" className="rounded-xl bg-[#FF7A00] px-3.5 py-2 text-xs font-bold text-white hover:brightness-105">
            1. Search Laptop
          </Link>
          <Link to="/compare?q=Acer%20Nitro" className="rounded-xl border border-white/20 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10">
            2. Compare
          </Link>
          <Link to="/assistant" className="rounded-xl border border-white/20 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10">
            3. Ask AI
          </Link>
        </div>
      </div>

      {/* Decision Insights */}
      <section className="ss-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[#1F1A17]">
            Decision Intelligence Alerts
          </h3>
          <Link to="/assistant" className="inline-flex items-center gap-1 text-xs font-semibold text-[#E85D04] hover:underline">
            Ask Copilot <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {insights.map((ins) => {
            const Icon = ins.type === 'warning' || ins.type === 'forecast' ? AlertTriangle : Lightbulb;
            const tone =
              ins.type === 'warning'
                ? 'border-amber-200 bg-amber-50/70'
                : ins.type === 'opportunity'
                  ? 'border-orange-200/75 bg-orange-50/55'
                  : 'border-orange-200 bg-orange-50/70';
            return (
              <div key={ins.id} className={`flex flex-col justify-between rounded-xl border p-4 ${tone}`}>
                <div>
                  <div className="flex items-start gap-2">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#1F1A17]" />
                    <p className="text-sm font-bold text-[#1F1A17]">{ins.title}</p>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">{ins.description}</p>
                </div>
                {ins.actionPath && (
                  <Link to={ins.actionPath} className="mt-3 text-xs font-semibold text-[#C2410C] hover:underline">
                    {ins.actionLabel} →
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Animated Budget Chart */}
      <div className="ss-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-extrabold text-[#1C130C]">
              Category Spend vs Budget Cap
            </h3>
            <p className="text-xs text-slate-500">Interactive live comparison across household categories</p>
          </div>
          <Link to="/analytics" className="btn-electric rounded-xl px-3 py-1.5 text-xs font-bold">
            Full Analytics →
          </Link>
        </div>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={snapshot.categoryBreakdown.filter((c) => c.category !== 'Savings').slice(0, 8)}>
              <defs>
                <linearGradient id="spendGradBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF7A00" />
                  <stop offset="100%" stopColor="#E85D04" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,122,0,0.12)" vertical={false} />
              <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(v: number) => formatMoney(v, currency)}
                contentStyle={{ borderRadius: '14px', border: '1px solid rgba(255,122,0,0.2)', boxShadow: '0 16px 36px -12px rgba(16,22,41,0.18)' }}
              />
              <Bar dataKey="allocated" name="Budget Cap" fill="#CBD5E1" radius={[8, 8, 0, 0]} />
              <Bar dataKey="spent" name="Actual Spend" fill="url(#spendGradBar)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Categories & Planned Purchases */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="ss-card p-5 lg:col-span-8">
          <h3 className="mb-4 font-display text-base font-extrabold text-[#1C130C]">
            Category-Wise Budget Utilization
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {snapshot.categoryBreakdown.map((cat) => {
              const meta = getCategoryMeta(cat.category);
              const barColor = cat.status === 'over' ? 'bg-rose-500' : cat.status === 'warning' ? 'bg-amber-500' : '';
              return (
                <TiltCard3D key={cat.category} intensity={4} glowColor="rgba(232,93,4,0.16)" className="rounded-xl">
                  <button
                    type="button"
                    onClick={() => openEditBudget(cat.category, cat.allocated)}
                    className="w-full rounded-xl border border-[#FF7A00]/12 bg-white/85 p-3.5 text-left transition hover:border-[#E85D04]/35 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.bg} ${meta.text}`}>
                        {cat.category}
                      </span>
                      <span className="text-xs font-extrabold tabular-nums text-[#1C130C]">{cat.pct}%</span>
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="font-display text-base font-extrabold text-[#1C130C] tabular-nums">
                        {formatMoney(cat.spent, currency)}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        of {formatMoney(cat.allocated, currency)}
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-orange-100/60">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, cat.pct)}%` }}
                        className={`h-full rounded-full ${barColor}`}
                        style={!barColor ? { background: 'linear-gradient(90deg, #FF7A00, #E85D04)' } : undefined}
                      />
                    </div>
                  </button>
                </TiltCard3D>
              );
            })}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="ss-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#1F1A17]">Planned Purchases</h3>
              <Link to="/shopping" className="text-xs font-semibold text-[#E85D04] hover:underline">
                View all
              </Link>
            </div>
            <div className="space-y-2.5">
              {pendingItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2.5 rounded-xl bg-orange-50/55 px-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#1F1A17]">{item.name}</p>
                    <p className="text-[11px] text-slate-500">{item.category} · {item.needOrWant}</p>
                  </div>
                  <span className="shrink-0 font-bold text-[#1F1A17] tabular-nums">
                    {formatMoney(item.quantity * item.estimatedUnitPrice, currency)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="ss-card p-5">
            <h3 className="mb-3 font-display text-base font-bold text-[#1F1A17]">Recent Expenses</h3>
            <div className="space-y-2.5">
              {recentExpenses.slice(0, 4).map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800">{e.title}</p>
                    <p className="text-[11px] text-slate-400">{formatDateShort(e.spentAt)}</p>
                  </div>
                  <span className="font-bold text-[#1F1A17] tabular-nums">
                    {formatMoney(e.amount, currency)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Budget Modal */}
      <Modal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        title="Set Monthly Category Budget"
        subtitle={`For ${formatMonthLabel(selectedMonth)}`}
      >
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Category (custom allowed)</label>
            <input
              type="text"
              list="ss-budget-categories"
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value)}
              className="w-full rounded-xl border border-orange-200/75 px-3 py-2.5 text-sm"
            />
            <datalist id="ss-budget-categories">
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Allocation ({currency})
            </label>
            <input
              type="number"
              min="0"
              required
              value={editAmount}
              onChange={(e) => setEditAmount(e.target.value)}
              className="w-full rounded-xl border border-orange-200/75 px-3 py-2.5 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Notes</label>
            <input
              type="text"
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className="w-full rounded-xl border border-orange-200/75 px-3 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBudgetModalOpen(false)} className="rounded-xl border border-orange-200/75 px-4 py-2 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)]">
              Save Budget
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
