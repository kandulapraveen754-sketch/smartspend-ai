import type {
  AiStructuredDecision,
  AvoidedPurchase,
  BudgetAllocation,
  CurrencyCode,
  DecisionInsight,
  Expense,
  ExpenseCategory,
  NeedOrWant,
  PurchaseDecisionScore,
  PurchaseScoreFactor,
  SavingsGoal,
  ShoppingItem,
  ShoppingPriority,
} from '../types';
import { DEMO_PRODUCT_CATALOG } from './demoData';
import { currentMonthKey, formatMoney, shiftMonthKey } from './format';

export interface SpendingSnapshot {
  month: string;
  monthlyIncome: number;
  totalBudget: number;
  nonSavingsBudget: number;
  totalSpent: number; // excluding Savings transfers
  totalSavedDeposits: number;
  confirmedDealSavings: number; // ONLY savings confirmed by user
  potentialComparisonSavings: number; // Unconfirmed estimate from shopping list / catalog
  avoidedPurchasesTotal: number;
  remainingSafeSpend: number;
  disposableSurplus: number; // income - spent - savings deposits
  burnRatePct: number;
  monthProgressPct: number;
  projectedMonthEndSpend: number;
  categoryBreakdown: Array<{
    category: ExpenseCategory;
    allocated: number;
    spent: number;
    remaining: number;
    pct: number;
    status: 'healthy' | 'warning' | 'over';
  }>;
  memberBreakdown: Array<{ member: string; amount: number; pct: number }>;
  pendingListCost: number;
  pendingListCount: number;
  budgetHealth: 'Healthy' | 'Watch' | 'Tight';
}

export function buildSpendingSnapshot(
  month: string,
  budgets: BudgetAllocation[],
  expenses: Expense[],
  shoppingItems: ShoppingItem[],
  monthlyIncome = 145000,
  avoidedPurchases: AvoidedPurchase[] = []
): SpendingSnapshot {
  const monthBudgets = budgets.filter((b) => b.month === month);
  const monthExpenses = expenses.filter((e) => e.spentAt.startsWith(month));
  const monthAvoided = avoidedPurchases.filter((a) => a.avoidedAt.startsWith(month));

  const nonSavingsBudgets = monthBudgets.filter((b) => b.category !== 'Savings');
  const totalBudget = monthBudgets.reduce((s, b) => s + b.allocatedAmount, 0);
  const nonSavingsBudget = nonSavingsBudgets.reduce((s, b) => s + b.allocatedAmount, 0);

  const spendByCat = new Map<ExpenseCategory, number>();
  const memberTotals = new Map<string, number>();

  let totalSpent = 0;
  let totalSavedDeposits = 0;
  let confirmedDealSavings = 0;

  for (const e of monthExpenses) {
    spendByCat.set(e.category, (spendByCat.get(e.category) ?? 0) + e.amount);
    if (e.savingsConfirmed !== false && (e.savedAmount ?? 0) > 0) {
      confirmedDealSavings += e.savedAmount ?? 0;
    }
    if (e.category === 'Savings') {
      totalSavedDeposits += e.amount;
    } else {
      totalSpent += e.amount;
      memberTotals.set(e.familyMember, (memberTotals.get(e.familyMember) ?? 0) + e.amount);
    }
  }

  const remainingSafeSpend = nonSavingsBudget - totalSpent;
  const disposableSurplus = monthlyIncome - totalSpent - totalSavedDeposits;
  const burnRatePct = nonSavingsBudget > 0 ? Math.round((totalSpent / nonSavingsBudget) * 100) : 0;

  const isCurrent = month === currentMonthKey();
  const now = new Date();
  const daysInMonth = new Date(
    Number(month.split('-')[0]),
    Number(month.split('-')[1]),
    0
  ).getDate();
  const dayOfMonth = isCurrent ? Math.max(1, now.getDate()) : daysInMonth;
  const monthProgressPct = Math.round((dayOfMonth / daysInMonth) * 100);
  const projectedMonthEndSpend =
    dayOfMonth > 0 ? Math.round((totalSpent / dayOfMonth) * daysInMonth) : totalSpent;

  const categorySet = new Set<ExpenseCategory>([
    ...monthBudgets.map((b) => b.category),
    ...Array.from(spendByCat.keys()),
  ]);

  const categoryBreakdown = Array.from(categorySet)
    .map((category) => {
      const allocated = monthBudgets.find((b) => b.category === category)?.allocatedAmount ?? 0;
      const spent = spendByCat.get(category) ?? 0;
      const remaining = allocated - spent;
      const pct = allocated > 0 ? Math.round((spent / allocated) * 100) : spent > 0 ? 100 : 0;
      const status: 'healthy' | 'warning' | 'over' =
        category === 'Savings'
          ? 'healthy'
          : allocated > 0 && spent > allocated
            ? 'over'
            : pct >= 82
              ? 'warning'
              : 'healthy';
      return { category, allocated, spent, remaining, pct, status };
    })
    .sort((a, b) => b.spent - a.spent);

  const memberBreakdown = Array.from(memberTotals.entries())
    .map(([member, amount]) => ({
      member,
      amount,
      pct: totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const pendingItems = shoppingItems.filter((i) => !i.purchased);
  const pendingListCost = pendingItems.reduce(
    (sum, item) => sum + item.quantity * item.estimatedUnitPrice,
    0
  );

  // Potential savings from demo comparisons matching pending items (never counted as actual savings!)
  const potentialComparisonSavings = pendingItems.reduce((sum, item) => {
    const match = DEMO_PRODUCT_CATALOG.find(
      (p) =>
        Boolean(p.brand) &&
        item.name.toLowerCase().includes((p.brand ?? '').toLowerCase()) &&
        item.name.toLowerCase().includes(p.name.split(' ')[1]?.toLowerCase() ?? '___')
    );
    return sum + (match ? match.potentialSavings * item.quantity : 0);
  }, 0);

  const avoidedPurchasesTotal = monthAvoided.reduce((s, a) => s + a.estimatedAmount, 0);

  const budgetHealth: SpendingSnapshot['budgetHealth'] =
    burnRatePct > 95 || remainingSafeSpend < 0 ? 'Tight' : burnRatePct >= 78 ? 'Watch' : 'Healthy';

  return {
    month,
    monthlyIncome,
    totalBudget,
    nonSavingsBudget,
    totalSpent,
    totalSavedDeposits,
    confirmedDealSavings,
    potentialComparisonSavings,
    avoidedPurchasesTotal,
    remainingSafeSpend,
    disposableSurplus,
    burnRatePct,
    monthProgressPct,
    projectedMonthEndSpend,
    categoryBreakdown,
    memberBreakdown,
    pendingListCost,
    pendingListCount: pendingItems.length,
    budgetHealth,
  };
}

export function buildMonthlyTrendSeries(
  expenses: Expense[],
  budgets: BudgetAllocation[],
  monthsBack = 6
) {
  const anchor = currentMonthKey();
  const baseBudget =
    budgets
      .filter((b) => b.month === anchor && b.category !== 'Savings')
      .reduce((s, b) => s + b.allocatedAmount, 0) || 100000;

  return Array.from({ length: monthsBack }, (_, idx) => {
    const key = shiftMonthKey(anchor, idx - (monthsBack - 1));
    const [y, m] = key.split('-').map(Number);
    const label = new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short' });
    const monthExp = expenses.filter((e) => e.spentAt.startsWith(key));
    const spent = monthExp
      .filter((e) => e.category !== 'Savings')
      .reduce((s, e) => s + e.amount, 0);
    const saved = monthExp
      .filter((e) => e.category === 'Savings')
      .reduce((s, e) => s + e.amount, 0);
    const dealSavings = monthExp
      .filter((e) => e.savingsConfirmed !== false)
      .reduce((s, e) => s + (e.savedAmount ?? 0), 0);
    const monthBudget =
      budgets
        .filter((b) => b.month === key && b.category !== 'Savings')
        .reduce((s, b) => s + b.allocatedAmount, 0) || baseBudget;

    return {
      month: label,
      key,
      budget: Math.round(monthBudget),
      spent: Math.round(spent),
      saved: Math.round(saved),
      dealSavings: Math.round(dealSavings),
      headroom: Math.round(monthBudget - spent),
    };
  });
}

export function calculatePurchaseDecisionScore(input: {
  price?: number | null;
  monthlyIncome?: number | null;
  remainingBudget?: number | null;
  needOrWant?: NeedOrWant | null;
  priority?: ShoppingPriority | null;
  hasVerifiedPriceComparison?: boolean;
  priceSavingsPct?: number;
  savingsGoalsProgressPct?: number | null;
  urgencyDays?: number | null;
}): PurchaseDecisionScore {
  const missingFields: string[] = [];

  if (!input.price || input.price <= 0) missingFields.push('Estimated or verified product price');
  if (!input.monthlyIncome || input.monthlyIncome <= 0) missingFields.push('Family monthly income');
  if (input.remainingBudget === undefined || input.remainingBudget === null)
    missingFields.push('Remaining monthly budget');
  if (!input.needOrWant) missingFields.push('Necessity classification (Need vs Want)');

  // Never fabricate a score if core inputs are missing
  if (missingFields.length > 0) {
    return {
      isComplete: false,
      totalScore: null,
      verdict: 'INCOMPLETE',
      summary:
        'Assessment incomplete — provide missing financial or product inputs to calculate a transparent Decision Score.',
      missingFields,
      factors: [],
    };
  }

  const price = input.price as number;
  const income = input.monthlyIncome as number;
  const remaining = input.remainingBudget as number;
  const needOrWant = input.needOrWant as NeedOrWant;
  const priority = input.priority ?? 'Planned';

  const factors: PurchaseScoreFactor[] = [];

  // 1. Budget Affordability (25 pts)
  let affordPts = 0;
  let affordStatus: PurchaseScoreFactor['status'] = 'risk';
  let affordExp = '';
  if (price <= remaining * 0.4) {
    affordPts = 25;
    affordStatus = 'good';
    affordExp = 'Comfortably fits under 40% of remaining monthly budget.';
  } else if (price <= remaining) {
    affordPts = 17;
    affordStatus = 'caution';
    affordExp = 'Fits within remaining budget, though leaves tighter buffer.';
  } else if (price <= income * 0.5) {
    affordPts = 8;
    affordStatus = 'caution';
    affordExp = 'Exceeds current remaining monthly budget — consider a sinking fund or EMI check.';
  } else {
    affordPts = 2;
    affordStatus = 'risk';
    affordExp = 'Exceeds 50% of monthly income and surpasses remaining budget.';
  }
  factors.push({ label: 'Budget Affordability', score: affordPts, maxScore: 25, status: affordStatus, explanation: affordExp });

  // 2. Necessity (20 pts)
  const necPts = needOrWant === 'Need' ? (priority === 'Essential' ? 20 : 16) : priority === 'Optional' ? 5 : 9;
  factors.push({
    label: 'Necessity',
    score: necPts,
    maxScore: 20,
    status: necPts >= 16 ? 'good' : necPts >= 9 ? 'caution' : 'risk',
    explanation:
      needOrWant === 'Need'
        ? `Classified as a ${priority} Need.`
        : `Classified as a ${priority} Want — delaying carries low downside.`,
  });

  // 3. Price Competitiveness (15 pts) — honest when unverified!
  let pricePts = 7;
  let priceStatus: PurchaseScoreFactor['status'] = 'missing';
  let priceExp = 'Unverified / demo price only — verify live listings on Amazon India, Flipkart, or Croma for full confidence.';
  if (input.hasVerifiedPriceComparison) {
    const pct = input.priceSavingsPct ?? 0;
    if (pct >= 12) {
      pricePts = 15;
      priceStatus = 'good';
      priceExp = `Verified comparison shows ~${pct}% savings vs highest checked seller.`;
    } else if (pct >= 5) {
      pricePts = 12;
      priceStatus = 'good';
      priceExp = `Verified price is ~${pct}% below highest compared listing.`;
    } else {
      pricePts = 9;
      priceStatus = 'caution';
      priceExp = 'Prices are closely clustered across checked stores.';
    }
  }
  factors.push({ label: 'Price Competitiveness', score: pricePts, maxScore: 15, status: priceStatus, explanation: priceExp });

  // 4. Financial Impact vs Monthly Income (15 pts)
  const pctIncome = Math.round((price / income) * 100);
  const impactPts = pctIncome <= 10 ? 15 : pctIncome <= 25 ? 11 : pctIncome <= 45 ? 6 : 2;
  factors.push({
    label: 'Financial Impact',
    score: impactPts,
    maxScore: 15,
    status: impactPts >= 11 ? 'good' : impactPts >= 6 ? 'caution' : 'risk',
    explanation: `Represents ${pctIncome}% of monthly household income.`,
  });

  // 5. Savings Goals Alignment (15 pts)
  const goalPct = input.savingsGoalsProgressPct ?? 50;
  const goalPts = goalPct >= 65 && price <= remaining ? 14 : goalPct >= 45 ? 10 : 6;
  factors.push({
    label: 'Savings Goals Alignment',
    score: goalPts,
    maxScore: 15,
    status: goalPts >= 12 ? 'good' : goalPts >= 9 ? 'caution' : 'risk',
    explanation:
      goalPct >= 65
        ? `Goals are healthy (~${goalPct}% funded).`
        : `Active goals are ~${goalPct}% funded — avoid draining reserves for wants.`,
  });

  // 6. Purchase Urgency (10 pts)
  const urgency = input.urgencyDays ?? 21;
  const urgPts = urgency <= 3 ? 10 : urgency <= 14 ? 7 : urgency <= 30 ? 5 : 3;
  factors.push({
    label: 'Purchase Urgency',
    score: urgPts,
    maxScore: 10,
    status: urgPts >= 7 ? 'good' : 'caution',
    explanation:
      urgency <= 3
        ? 'Immediate requirement.'
        : `Planned timeframe (~${urgency} days) allows waiting for verified sales or better alternatives.`,
  });

  const totalScore = factors.reduce((s, f) => s + (f.score ?? 0), 0);
  const verdict: PurchaseDecisionScore['verdict'] =
    totalScore >= 72 ? 'BUY NOW' : totalScore >= 50 ? 'CONSIDER' : 'WAIT';

  const summary =
    verdict === 'BUY NOW'
      ? `Strong fit (${totalScore}/100). Affordable, high necessity, and minimal disruption to savings goals.`
      : verdict === 'CONSIDER'
        ? `Moderate fit (${totalScore}/100). Compare verified store offers or phase into your next budget cycle.`
        : `Hold off (${totalScore}/100). High budget impact or low urgency relative to your current monthly headroom.`;

  return {
    isComplete: true,
    totalScore,
    verdict,
    summary,
    factors,
    missingFields: input.hasVerifiedPriceComparison
      ? []
      : ['Verified live store price (currently demo/manual estimate)'],
  };
}

export function generateDecisionInsights(
  snapshot: SpendingSnapshot,
  goals: SavingsGoal[],
  currency: CurrencyCode
): DecisionInsight[] {
  const insights: DecisionInsight[] = [];
  const overCats = snapshot.categoryBreakdown.filter((c) => c.status === 'over');
  const warnCats = snapshot.categoryBreakdown.filter((c) => c.status === 'warning');

  if (overCats.length > 0) {
    const top = overCats[0];
    insights.push({
      id: 'ins-over',
      type: 'warning',
      title: `${top.category} exceeded its monthly cap`,
      description: `Spent ${formatMoney(top.spent, currency)} vs ${formatMoney(top.allocated, currency)} (${top.pct}%). Pause discretionary buys or reallocate.`,
      impactAmount: top.spent - top.allocated,
      actionLabel: 'Review Expenses',
      actionPath: '/expenses',
    });
  } else if (warnCats.length > 0) {
    const top = warnCats[0];
    insights.push({
      id: 'ins-warn',
      type: 'warning',
      title: `${top.category} is at ${top.pct}% utilization`,
      description: `${formatMoney(Math.max(0, top.remaining), currency)} left in ${top.category}. Check verified offers before buying more.`,
      impactAmount: Math.max(0, top.remaining),
      actionLabel: 'Compare Prices',
      actionPath: '/compare',
    });
  }

  if (snapshot.pendingListCount > 0) {
    insights.push({
      id: 'ins-planned',
      type: 'opportunity',
      title: `${snapshot.pendingListCount} planned purchases (${formatMoney(snapshot.pendingListCost, currency)})`,
      description: `Score big-ticket items like laptops or appliances against your income & goals before confirming.`,
      impactAmount: snapshot.pendingListCost,
      actionLabel: 'Open Shopping List',
      actionPath: '/shopping',
    });
  }

  if (snapshot.confirmedDealSavings > 0 || snapshot.avoidedPurchasesTotal > 0) {
    insights.push({
      id: 'ins-confirmed',
      type: 'positive',
      title: `${formatMoney(snapshot.confirmedDealSavings + snapshot.avoidedPurchasesTotal, currency)} confirmed wins`,
      description: `${formatMoney(snapshot.confirmedDealSavings, currency)} verified purchase discounts + ${formatMoney(snapshot.avoidedPurchasesTotal, currency)} from avoided impulse buys.`,
      impactAmount: snapshot.confirmedDealSavings + snapshot.avoidedPurchasesTotal,
      actionLabel: 'View Analytics',
      actionPath: '/analytics',
    });
  }

  if (snapshot.remainingSafeSpend > 0) {
    const leadGoal = goals[0];
    insights.push({
      id: 'ins-surplus',
      type: 'positive',
      title: `${formatMoney(snapshot.remainingSafeSpend, currency)} budget headroom`,
      description: leadGoal
        ? `Keep discretionary buys in check to accelerate "${leadGoal.title}".`
        : `Your burn rate (${snapshot.burnRatePct}%) stays comfortably within plan.`,
      impactAmount: snapshot.remainingSafeSpend,
      actionLabel: 'Ask AI Advisor',
      actionPath: '/assistant',
    });
  }

  return insights.slice(0, 4);
}

/**
 * Honest structured local Decision Intelligence responder when GEMINI_API_KEY
 * is not configured on the Supabase Edge Function.
 */
export function generateLocalAiDecision(
  prompt: string,
  snapshot: SpendingSnapshot,
  goals: SavingsGoal[],
  currency: CurrencyCode
): { content: string; decision: AiStructuredDecision } {
  const q = prompt.toLowerCase();
  const goalPct =
    goals.length > 0
      ? Math.round(
          (goals.reduce((s, g) => s + g.currentAmount, 0) /
            Math.max(1, goals.reduce((s, g) => s + g.targetAmount, 0))) *
            100
        )
      : 0;

  if (q.includes('laptop') || q.includes('80,000') || q.includes('80000') || q.includes('nitro')) {
    const estPrice = 72990;
    const fitsMonthly = estPrice <= snapshot.remainingSafeSpend;
    const decision: AiStructuredDecision = {
      verdict: fitsMonthly ? 'BUY NOW' : 'CONSIDER',
      summary:
        'A laptop under ₹80,000 (e.g., Acer Nitro V 15 sample ~₹72,990) is solid value if it supports work or college. Compare live festival bank offers first.',
      affordabilityAnalysis: `Monthly income: ${formatMoney(snapshot.monthlyIncome, currency)} · Remaining monthly budget: ${formatMoney(snapshot.remainingSafeSpend, currency)} · Goal funding: ${goalPct}%. ${
        fitsMonthly
          ? 'Fits within remaining budget headroom.'
          : 'Exceeds single-month remaining budget — better funded via your Tech/Laptop Upgrade Goal (sinking fund).'
      }`,
      financialImpact: `At ~${formatMoney(estPrice, currency)} (demo estimate), this represents ~${Math.round((estPrice / Math.max(1, snapshot.monthlyIncome)) * 100)}% of one month’s household income.`,
      alternatives: [
        'Acer Nitro V 15 (RTX 4050, 16GB) — balanced performance for coding/gaming (demo ref ~₹72,990)',
        'Thin-and-light i5/Ryzen 5 16GB ultrabook (~₹52,000–₹60,000) if heavy GPU is not needed',
        'Use existing device 1–2 months while saving into your Laptop Goal to pay without EMI interest',
      ],
      potentialSavingsLabel: 'Demo spread shows up to ₹4,500 difference across sample stores (unverified — confirm live prices).',
      confidenceLevel: 'Medium',
      missingInfo: ['Verified live store price & bank card offers', 'Exact GPU/battery requirement', 'Current cash balance outside tracked goals'],
      dataNotice: 'AI reasoning (Local Fallback Engine). Product prices cited are DEMO data only — not real-time verified prices.',
    };
    return {
      content: `### Decision: ${decision.verdict} — Laptop under ₹80,000\n\n${decision.summary}\n\n- **Affordability:** ${decision.affordabilityAnalysis}\n- **Impact:** ${decision.financialImpact}\n- **Note:** Verify live Amazon India, Flipkart, Croma & Reliance Digital prices before ordering.`,
      decision,
    };
  }

  if (q.includes('iphone') || q.includes('phone') || q.includes('mobile') || q.includes('afford')) {
    const estPrice = 79900;
    const verdict: AiStructuredDecision['verdict'] =
      snapshot.disposableSurplus > estPrice * 0.85 ? 'CONSIDER' : 'WAIT';
    const decision: AiStructuredDecision = {
      verdict,
      summary:
        'A flagship smartphone (~₹79,900 demo estimate) is a major discretionary upgrade unless your current phone is broken or essential for work.',
      affordabilityAnalysis: `Monthly income: ${formatMoney(snapshot.monthlyIncome, currency)} · Remaining budget: ${formatMoney(snapshot.remainingSafeSpend, currency)} · Disposable surplus after savings: ${formatMoney(snapshot.disposableSurplus, currency)}.`,
      financialImpact: `Represents ~${Math.round((estPrice / Math.max(1, snapshot.monthlyIncome)) * 100)}% of monthly income. Funding via emergency savings is not recommended.`,
      alternatives: [
        'Keep current phone 6–12 more months and build a dedicated Phone Upgrade fund',
        'Evaluate value mid-range 5G phones (₹22,000–₹38,000) to preserve ₹40,000+ for goals',
        'Check authorized exchange value only when verified live',
      ],
      potentialSavingsLabel: 'Switching to a mid-range alternative saves an estimated ₹40,000+ (depends on chosen model).',
      confidenceLevel: 'Medium',
      missingInfo: ['Verified live pricing & exchange value', 'Condition of your current smartphone', 'Exact model/storage chosen'],
      dataNotice: 'AI reasoning (Local Fallback Engine). Sample pricing is DEMO data, not live retail pricing.',
    };
    return {
      content: `### Decision: ${decision.verdict} — Smartphone Affordability Check\n\n${decision.summary}\n\n- **Impact:** ${decision.financialImpact}\n- **Next Step:** Score this purchase in the Smart Shopping List before buying.`,
      decision,
    };
  }

  if (q.includes('refrigerator') || q.includes('fridge') || q.includes('appliance') || q.includes('tv')) {
    const decision: AiStructuredDecision = {
      verdict: snapshot.remainingSafeSpend >= 25000 ? 'BUY NOW' : 'CONSIDER',
      summary:
        'Replacing an aging energy-inefficient appliance (like an 11-year-old refrigerator) can be worthwhile due to lower power bills and reliability — especially with exchange credit.',
      affordabilityAnalysis: `Remaining budget: ${formatMoney(snapshot.remainingSafeSpend, currency)} · Tech/Home Goal progress: ${goalPct}%.`,
      financialImpact: 'Estimated ₹24,990–₹26,490 demo range for a 242L 3-Star model (~17% of monthly income).',
      alternatives: [
        'Check 3-Star vs 4-Star energy labels for long-term electricity savings',
        'Compare authorized offline dealers (Croma / Reliance Digital) with exchange bonuses',
      ],
      potentialSavingsLabel: 'Demo comparison spread: ~₹1,500 before any exchange offer (unverified).',
      confidenceLevel: 'Medium',
      missingInfo: ['Verified live retailer quote & exchange offer', 'Old appliance repair cost estimate'],
      dataNotice: 'AI reasoning (Local Fallback Engine). All store prices shown are DEMO data.',
    };
    return {
      content: `### Decision: ${decision.verdict} — Home Appliance Check\n\n${decision.summary}`,
      decision,
    };
  }

  // General budget / overspending check
  const topTight = snapshot.categoryBreakdown
    .filter((c) => c.category !== 'Savings')
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 3);

  const decision: AiStructuredDecision = {
    verdict: snapshot.budgetHealth === 'Tight' ? 'WAIT' : 'CONSIDER',
    summary: `Your household is at ${snapshot.burnRatePct}% budget utilization (${snapshot.budgetHealth}). Focus new purchases on essential Needs until month-end.`,
    affordabilityAnalysis: `Income: ${formatMoney(snapshot.monthlyIncome, currency)} · Spent: ${formatMoney(snapshot.totalSpent, currency)} · Remaining budget: ${formatMoney(snapshot.remainingSafeSpend, currency)} · Saved: ${formatMoney(snapshot.totalSavedDeposits, currency)}.`,
    financialImpact: `Highest utilization categories: ${topTight.map((c) => `${c.category} (${c.pct}%)`).join(', ') || 'None logged yet'}.`,
    alternatives: [
      'Log any planned electronics or fashion buys in Smart Shopping List with Need vs Want tags',
      'Compare live prices manually on Amazon India, Flipkart, Myntra, Croma & Reliance Digital',
      'Move avoided impulse buys into your Emergency Reserve',
    ],
    potentialSavingsLabel: `${formatMoney(snapshot.confirmedDealSavings, currency)} confirmed discounts + ${formatMoney(snapshot.avoidedPurchasesTotal, currency)} avoided purchases this month.`,
    confidenceLevel: 'High',
    missingInfo: ['Live external store prices (connect authorized API or enter manually)'],
    dataNotice: 'Local Decision Engine grounded in your live workspace numbers. Connect GEMINI_API_KEY in Supabase Secrets for live Google Gemini AI.',
  };

  return {
    content: `### Family Budget & Spending Audit\n\n${decision.summary}\n\n${topTight.map((c) => `- **${c.category}**: ${formatMoney(c.spent, currency)} / ${formatMoney(c.allocated, currency)} (**${c.pct}%**)`).join('\n')}`,
    decision,
  };
}
