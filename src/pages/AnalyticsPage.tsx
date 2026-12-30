import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Ban, PiggyBank, Plus, Scale, Target, Trash2 } from 'lucide-react';
import { KpiCard } from '../components/ui/KpiCard';
import { Modal } from '../components/ui/Modal';
import { useAppData } from '../context/AppDataContext';
import { formatDateShort, formatMoney, getCategoryMeta } from '../lib/format';
import { buildMonthlyTrendSeries, buildSpendingSnapshot } from '../lib/intelligence';
import type { SavingsGoal } from '../types';

export function AnalyticsPage() {
  const {
    household,
    budgets,
    expenses,
    shoppingItems,
    avoidedPurchases,
    savingsGoals,
    selectedMonth,
    currency,
    addSavingsGoal,
    contributeToGoal,
    deleteSavingsGoal,
    deleteAvoidedPurchase,
  } = useAppData();

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('50000');
  const [currentAmount, setCurrentAmount] = useState('5000');
  const [targetDate, setTargetDate] = useState('2027-10-01');
  const [category, setCategory] = useState<SavingsGoal['category']>('Emergency');
  const [monthlyContribution, setMonthlyContribution] = useState('5000');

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

  const trendSeries = useMemo(() => buildMonthlyTrendSeries(expenses, budgets, 6), [expenses, budgets]);

  const categoryPie = useMemo(
    () =>
      snapshot.categoryBreakdown
        .filter((c) => c.category !== 'Savings' && c.spent > 0)
        .map((c) => ({
          name: c.category,
          value: Math.round(c.spent),
          color: getCategoryMeta(c.category).color,
        })),
    [snapshot.categoryBreakdown]
  );

  const totalGoalTarget = savingsGoals.reduce((s, g) => s + g.targetAmount, 0);
  const totalGoalCurrent = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addSavingsGoal({
      title: title.trim(),
      targetAmount: Math.max(100, Number(targetAmount) || 10000),
      currentAmount: Math.max(0, Number(currentAmount) || 0),
      targetDate,
      category,
      monthlyContribution: Math.max(0, Number(monthlyContribution) || 0),
      color: '#E85D04',
    });
    setTitle('');
    setGoalModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Honest Separation: Confirmed vs Potential Savings vs Avoided */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Confirmed Actual Savings"
          value={formatMoney(snapshot.confirmedDealSavings, currency)}
          subtitle="Only confirmed purchased discounts"
          trend="Actual"
          trendTone="positive"
          icon={PiggyBank}
          accent="emerald"
        />
        <KpiCard
          label="Avoided Unnecessary Buys"
          value={formatMoney(snapshot.avoidedPurchasesTotal, currency)}
          subtitle={`${avoidedPurchases.length} skipped purchases logged`}
          trend="Decision Win"
          trendTone="positive"
          icon={Ban}
          accent="blue"
        />
        <KpiCard
          label="Potential Comparison Spread"
          value={formatMoney(snapshot.potentialComparisonSavings, currency)}
          subtitle="NOT counted until purchased"
          trend="Estimate"
          trendTone="neutral"
          icon={Scale}
          accent="amber"
        />
        <KpiCard
          label="Savings Goals Funded"
          value={`${totalGoalTarget > 0 ? Math.round((totalGoalCurrent / totalGoalTarget) * 100) : 0}%`}
          subtitle={`${formatMoney(totalGoalCurrent, currency, { compact: true })} / ${formatMoney(totalGoalTarget, currency, { compact: true })}`}
          trend={`${savingsGoals.length} goals`}
          trendTone="neutral"
          icon={Target}
          accent="indigo"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="ss-card p-5 lg:col-span-7">
          <h3 className="mb-1 font-display text-base font-bold text-[#1F1A17]">
            Planned Budget vs Actual Expenses (6 Months)
          </h3>
          <p className="mb-4 text-xs text-slate-500">All universal household categories</p>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF1" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v: number) => formatMoney(v, currency)} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="budget" name="Budget Cap" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="spent" name="Actual Spend" fill="#1F1A17" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="ss-card p-5 lg:col-span-5">
          <h3 className="mb-1 font-display text-base font-bold text-[#1F1A17]">
            Category Spending Share
          </h3>
          <p className="mb-4 text-xs text-slate-500">{selectedMonth}</p>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryPie} cx="50%" cy="46%" innerRadius={58} outerRadius={90} paddingAngle={2} dataKey="value">
                  {categoryPie.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatMoney(v, currency)} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Savings Trend + Avoided Purchases */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="ss-card p-5 lg:col-span-7">
          <h3 className="mb-4 font-display text-base font-bold text-[#1F1A17]">
            Monthly Savings Trends
          </h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF1" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v: number) => formatMoney(v, currency)} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area type="monotone" dataKey="saved" name="Goal Deposits" stroke="#E85D04" fill="#E85D0422" strokeWidth={2.5} />
                <Area type="monotone" dataKey="dealSavings" name="Confirmed Discounts" stroke="#1F1A17" fill="#1F1A1718" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="ss-card p-5 lg:col-span-5">
          <h3 className="mb-3 font-display text-base font-bold text-[#1F1A17]">
            Avoided Unnecessary Purchases
          </h3>
          <div className="space-y-2.5 max-h-[250px] overflow-y-auto">
            {avoidedPurchases.length === 0 ? (
              <p className="text-xs text-slate-500">
                Use the <strong>Skip</strong> button on your Shopping List to track impulse buys avoided.
              </p>
            ) : (
              avoidedPurchases.map((a) => (
                <div key={a.id} className="flex items-start justify-between gap-3 rounded-xl bg-orange-50/55 p-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#1F1A17]">{a.productName}</p>
                    <p className="text-[11px] text-slate-500">{a.category} · {formatDateShort(a.avoidedAt)}</p>
                    {a.reason && <p className="mt-0.5 text-[11px] text-slate-400">{a.reason}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-bold text-[#C2410C] tabular-nums">
                      {formatMoney(a.estimatedAmount, currency)}
                    </span>
                    <button type="button" onClick={() => void deleteAvoidedPurchase(a.id)} className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Savings Goals */}
      <section className="ss-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[#1F1A17]">Family Savings Goals</h3>
          <button type="button" onClick={() => setGoalModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-3.5 py-2 text-xs font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)]">
            <Plus className="h-4 w-4" /> New Goal
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {savingsGoals.map((g) => {
            const pct = Math.min(100, Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100));
            return (
              <div key={g.id} className="rounded-2xl border border-orange-100 bg-orange-50/55 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 shadow-xs">{g.category}</span>
                    <h4 className="mt-1.5 font-display text-base font-bold text-[#1F1A17]">{g.title}</h4>
                    <p className="text-xs text-slate-500">Target {formatDateShort(g.targetDate)}</p>
                  </div>
                  <button type="button" onClick={() => void deleteSavingsGoal(g.id)} className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="font-display text-xl font-bold text-[#1F1A17] tabular-nums">{formatMoney(g.currentAmount, currency)}</span>
                  <span className="text-xs font-semibold text-slate-500">{pct}% of {formatMoney(g.targetAmount, currency)}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full rounded-full bg-[#FF7A00]" style={{ width: `${pct}%` }} />
                </div>
                <button
                  type="button"
                  onClick={() => void contributeToGoal(g.id, 2000)}
                  className="mt-3 rounded-lg bg-[#1F1A17] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#E85D04]"
                >
                  + Add {formatMoney(2000, currency)}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <Modal open={goalModalOpen} onClose={() => setGoalModalOpen(false)} title="New Savings Goal">
        <form onSubmit={handleCreateGoal} className="space-y-3.5">
          <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Goal name (e.g. New Laptop Fund)" className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" min="1" required value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} placeholder="Target" className="rounded-xl border border-orange-200/75 px-3 py-2 text-sm tabular-nums" />
            <input type="number" min="0" value={currentAmount} onChange={(e) => setCurrentAmount(e.target.value)} placeholder="Current" className="rounded-xl border border-orange-200/75 px-3 py-2 text-sm tabular-nums" />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <select value={category} onChange={(e) => setCategory(e.target.value as SavingsGoal['category'])} className="rounded-xl border border-orange-200/75 px-2 py-2 text-xs">
              <option value="Emergency">Emergency</option>
              <option value="Tech">Tech</option>
              <option value="Education">Education</option>
              <option value="Travel">Travel</option>
              <option value="Home">Home</option>
              <option value="Health">Health</option>
            </select>
            <input type="number" min="0" value={monthlyContribution} onChange={(e) => setMonthlyContribution(e.target.value)} className="rounded-xl border border-orange-200/75 px-2 py-2 text-sm tabular-nums" />
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="rounded-xl border border-orange-200/75 px-2 py-2 text-xs" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setGoalModalOpen(false)} className="rounded-xl border border-orange-200/75 px-4 py-2 text-sm font-semibold">Cancel</button>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)]">Create</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
