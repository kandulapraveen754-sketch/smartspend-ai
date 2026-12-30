import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { Modal } from './Modal';
import { useAppData } from '../../context/AppDataContext';
import { formatMoney } from '../../lib/format';
import { buildSpendingSnapshot, calculatePurchaseDecisionScore } from '../../lib/intelligence';
import type { NeedOrWant, ShoppingPriority } from '../../types';

interface DecisionScoreModalProps {
  open: boolean;
  onClose: () => void;
  initialName?: string;
  initialPrice?: number;
  initialSavingsPct?: number;
  initialVerified?: boolean;
  initialNeedOrWant?: NeedOrWant;
  initialPriority?: ShoppingPriority;
}

export function DecisionScoreModal({
  open,
  onClose,
  initialName = 'Planned Purchase',
  initialPrice = 0,
  initialSavingsPct = 0,
  initialVerified = false,
  initialNeedOrWant = 'Need',
  initialPriority = 'Planned',
}: DecisionScoreModalProps) {
  const { household, budgets, expenses, shoppingItems, savingsGoals, avoidedPurchases, selectedMonth, currency } =
    useAppData();

  const [price, setPrice] = useState(initialPrice > 0 ? String(initialPrice) : '');
  const [needOrWant, setNeedOrWant] = useState<NeedOrWant>(initialNeedOrWant);
  const [priority, setPriority] = useState<ShoppingPriority>(initialPriority);
  const [urgencyDays, setUrgencyDays] = useState('14');
  const [hasVerified, setHasVerified] = useState(initialVerified);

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

  const goalPct = useMemo(() => {
    const target = savingsGoals.reduce((s, g) => s + g.targetAmount, 0);
    const current = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
    return target > 0 ? Math.round((current / target) * 100) : null;
  }, [savingsGoals]);

  const result = useMemo(
    () =>
      calculatePurchaseDecisionScore({
        price: Number(price) || null,
        monthlyIncome: snapshot.monthlyIncome || null,
        remainingBudget: snapshot.nonSavingsBudget > 0 ? snapshot.remainingSafeSpend : null,
        needOrWant,
        priority,
        hasVerifiedPriceComparison: hasVerified,
        priceSavingsPct: initialSavingsPct,
        savingsGoalsProgressPct: goalPct,
        urgencyDays: Number(urgencyDays) || 14,
      }),
    [price, snapshot, needOrWant, priority, hasVerified, initialSavingsPct, goalPct, urgencyDays]
  );

  const verdictColor =
    result.verdict === 'BUY NOW'
      ? 'bg-[#FF7A00] text-white'
      : result.verdict === 'CONSIDER'
        ? 'bg-amber-500 text-white'
        : result.verdict === 'WAIT'
          ? 'bg-rose-600 text-white'
          : 'bg-slate-700 text-white';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Intelligent Purchase Decision Score"
      subtitle={initialName}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        {/* Editable inputs */}
        <div className="grid gap-3 rounded-xl bg-orange-50/55 p-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Price ({currency})
            </label>
            <input
              type="number"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Enter price"
              className="w-full rounded-lg border border-orange-200/75 bg-white px-3 py-2 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Timeframe (days until needed)
            </label>
            <input
              type="number"
              min="1"
              max="365"
              value={urgencyDays}
              onChange={(e) => setUrgencyDays(e.target.value)}
              className="w-full rounded-lg border border-orange-200/75 bg-white px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Need or Want</label>
            <select
              value={needOrWant}
              onChange={(e) => setNeedOrWant(e.target.value as NeedOrWant)}
              className="w-full rounded-lg border border-orange-200/75 bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="Need">Need (Essential / Practical)</option>
              <option value="Want">Want (Discretionary / Upgrade)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as ShoppingPriority)}
              className="w-full rounded-lg border border-orange-200/75 bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="Essential">Essential</option>
              <option value="Planned">Planned</option>
              <option value="Optional">Optional</option>
            </select>
          </div>
          <label className="col-span-full flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={hasVerified}
              onChange={(e) => setHasVerified(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#E85D04]"
            />
            I verified live prices on authorized retailers (Amazon India / Flipkart / Croma / etc.)
          </label>
        </div>

        {/* Score Header */}
        <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#1F1A17] p-5 text-white">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Decision Verdict
            </p>
            <div className="mt-1.5 flex items-center gap-2.5">
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${verdictColor}`}>
                {result.verdict}
              </span>
              {result.isComplete && (
                <span className="font-display text-2xl font-bold tabular-nums">
                  {result.totalScore} / 100
                </span>
              )}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">{result.summary}</p>
          </div>
        </div>

        {/* Factor breakdown */}
        {!result.isComplete ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <div className="flex items-center gap-2 font-bold">
              <ShieldAlert className="h-4 w-4" />
              Incomplete assessment — score withheld to prevent guessing
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {result.missingFields.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="space-y-2.5">
            {result.factors.map((f) => {
              const pct = Math.round(((f.score ?? 0) / f.maxScore) * 100);
              const Icon = f.status === 'good' ? CheckCircle2 : f.status === 'missing' ? Info : AlertCircle;
              const barColor =
                f.status === 'good'
                  ? 'bg-[#FF7A00]'
                  : f.status === 'missing'
                    ? 'bg-slate-400'
                    : f.status === 'caution'
                      ? 'bg-amber-500'
                      : 'bg-rose-500';
              return (
                <div key={f.label} className="rounded-xl border border-orange-100 bg-white p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                      <Icon className="h-3.5 w-3.5 text-slate-500" />
                      {f.label}
                    </span>
                    <span className="font-bold tabular-nums text-slate-900">
                      {f.score} / {f.maxScore}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-orange-100/60">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">{f.explanation}</p>
                </div>
              );
            })}
          </div>
        )}

        <p className="text-[11px] text-slate-400">
          Context used: Income {formatMoney(snapshot.monthlyIncome, currency)}/mo · Remaining budget{' '}
          {formatMoney(snapshot.remainingSafeSpend, currency)}.
        </p>
      </div>
    </Modal>
  );
}
