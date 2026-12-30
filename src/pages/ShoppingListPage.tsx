import React, { useMemo, useState } from 'react';
import {
  Ban,
  Calendar,
  Check,
  ExternalLink,
  Gauge,
  Plus,
  Receipt,
  Repeat,
  Scale,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DecisionScoreModal } from '../components/ui/DecisionScoreModal';
import { GlowParticles, ShoppingBasket3D } from '../components/ui/Motion3D';
import { Modal } from '../components/ui/Modal';
import { useAppData } from '../context/AppDataContext';
import {
  NEED_OR_WANT_OPTIONS,
  PRODUCT_CATEGORIES,
  SHOPPING_PRIORITIES,
  formatDateShort,
  formatMoney,
  getCategoryMeta,
  todayIsoDate,
} from '../lib/format';
import { buildSpendingSnapshot, calculatePurchaseDecisionScore } from '../lib/intelligence';
import type { ExpenseCategory, NeedOrWant, ShoppingItem, ShoppingPriority } from '../types';

export function ShoppingListPage() {
  const {
    household,
    shoppingItems,
    budgets,
    expenses,
    avoidedPurchases,
    savingsGoals,
    selectedMonth,
    currency,
    addShoppingItem,
    updateShoppingItem,
    deleteShoppingItem,
    confirmPurchaseToExpense,
    addAvoidedPurchase,
  } = useAppData();

  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'purchased'>('all');
  const [filterNeed, setFilterNeed] = useState<'all' | 'Need' | 'Want'>('all');
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  // Add item form
  const [name, setName] = useState('');
  const [brandModel, setBrandModel] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Laptops');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('unit');
  const [unitPrice, setUnitPrice] = useState('');
  const [retailer, setRetailer] = useState('Amazon India');
  const [productUrl, setProductUrl] = useState('');
  const [priority, setPriority] = useState<ShoppingPriority>('Planned');
  const [needOrWant, setNeedOrWant] = useState<NeedOrWant>('Need');
  const [plannedDate, setPlannedDate] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [notes, setNotes] = useState('');

  // Confirm purchase modal
  const [confirmItem, setConfirmItem] = useState<ShoppingItem | null>(null);
  const [paidPrice, setPaidPrice] = useState('');
  const [confirmedSaved, setConfirmedSaved] = useState('0');
  const [paidMerchant, setPaidMerchant] = useState('');

  // Score modal
  const [scoreItem, setScoreItem] = useState<ShoppingItem | null>(null);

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
    const t = savingsGoals.reduce((s, g) => s + g.targetAmount, 0);
    const c = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
    return t > 0 ? Math.round((c / t) * 100) : null;
  }, [savingsGoals]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shoppingItems.filter((i) => {
      if (filterStatus === 'active' && i.purchased) return false;
      if (filterStatus === 'purchased' && !i.purchased) return false;
      if (filterNeed !== 'all' && i.needOrWant !== filterNeed) return false;
      if (
        q &&
        !i.name.toLowerCase().includes(q) &&
        !(i.brandModel ?? '').toLowerCase().includes(q) &&
        !i.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [shoppingItems, filterStatus, filterNeed, search]);

  const activeTotal = shoppingItems
    .filter((i) => !i.purchased)
    .reduce((s, i) => s + i.quantity * i.estimatedUnitPrice, 0);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addShoppingItem({
      name: name.trim(),
      brandModel: brandModel.trim() || undefined,
      category,
      quantity: Math.max(1, Number(quantity) || 1),
      unit: unit.trim() || 'unit',
      estimatedUnitPrice: Math.max(0, Number(unitPrice) || 0),
      preferredRetailer: retailer.trim() || 'Compare Stores',
      productUrl: productUrl.trim() || undefined,
      priority,
      needOrWant,
      plannedPurchaseDate: plannedDate || undefined,
      isRecurring,
      purchased: false,
      addedBy: household.familyMembers[0] || 'Family',
      notes: notes.trim() || undefined,
    });
    setName('');
    setBrandModel('');
    setUnitPrice('');
    setProductUrl('');
    setNotes('');
    setAddOpen(false);
  };

  const openConfirmModal = (item: ShoppingItem) => {
    setConfirmItem(item);
    setPaidPrice(String(item.quantity * item.estimatedUnitPrice));
    setConfirmedSaved('0');
    setPaidMerchant(item.preferredRetailer);
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmItem) return;
    await confirmPurchaseToExpense(
      confirmItem,
      Math.max(0, Number(paidPrice) || 0),
      Math.max(0, Number(confirmedSaved) || 0),
      paidMerchant.trim() || confirmItem.preferredRetailer
    );
    setConfirmItem(null);
  };

  const handleAvoid = async (item: ShoppingItem) => {
    await addAvoidedPurchase({
      productName: item.name,
      category: item.category,
      estimatedAmount: Math.max(1, item.quantity * item.estimatedUnitPrice),
      reason: `Skipped ${item.needOrWant} from Smart Shopping List`,
      avoidedAt: todayIsoDate(),
    });
    await deleteShoppingItem(item.id);
  };

  return (
    <div className="space-y-6">
      {/* Futuristic 3D Shopping Basket Banner */}
      <div className="ss-dark-card relative overflow-hidden p-6 text-white">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#FFB000]/25 blur-3xl" />
        <GlowParticles count={8} />
        <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-5">
            <ShoppingBasket3D className="shrink-0" />
            <div>
              <span className="rounded-full bg-[#FF7A00]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#86efac]">
                Universal Smart List
              </span>
              <h2 className="mt-1.5 font-display text-2xl font-extrabold">
                {shoppingItems.filter((i) => !i.purchased).length} Active Items ·{' '}
                <span className="text-[#FFB000] tabular-nums">{formatMoney(activeTotal, currency)}</span>
              </h2>
              <div className="mt-2 h-2 w-56 overflow-hidden rounded-full bg-white/15 sm:w-72">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#FF7A00] via-[#FFB000] to-[#FF7A00] transition-all duration-500"
                  style={{
                    width: `${
                      shoppingItems.length > 0
                        ? Math.round(
                            (shoppingItems.filter((i) => i.purchased).length / shoppingItems.length) * 100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-300">
                {shoppingItems.filter((i) => i.purchased).length} of {shoppingItems.length} completed
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="btn-emerald-glow inline-flex shrink-0 items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-bold"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* Summary Row */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="ss-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Planned Purchases Total
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#1F1A17] tabular-nums">
            {formatMoney(activeTotal, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {shoppingItems.filter((i) => !i.purchased).length} active across all categories
          </p>
        </div>

        <div className="ss-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Remaining Monthly Budget
          </p>
          <p
            className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${
              snapshot.remainingSafeSpend >= 0 ? 'text-[#C2410C]' : 'text-rose-600'
            }`}
          >
            {formatMoney(snapshot.remainingSafeSpend, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {activeTotal > snapshot.remainingSafeSpend
              ? 'Planned total exceeds single-month buffer — use goals!'
              : 'Comfortably inside current monthly cap'}
          </p>
        </div>

        <div className="ss-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Need vs Want Split
          </p>
          <div className="mt-2 flex items-center gap-3 text-sm font-bold">
            <span className="rounded-lg bg-orange-50 px-3 py-1.5 text-[#C2410C]">
              {shoppingItems.filter((i) => !i.purchased && i.needOrWant === 'Need').length} Needs
            </span>
            <span className="rounded-lg bg-amber-50 px-3 py-1.5 text-amber-700">
              {shoppingItems.filter((i) => !i.purchased && i.needOrWant === 'Want').length} Wants
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Estimated savings are only counted once you confirm a purchase.
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="ss-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products, brands, models…"
              className="w-full rounded-xl border border-orange-200/75 bg-orange-50/55 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <div className="inline-flex rounded-xl bg-orange-100/60 p-1 text-xs font-semibold">
            {(['all', 'active', 'purchased'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterStatus(t)}
                className={`rounded-lg px-3 py-1.5 capitalize ${
                  filterStatus === t ? 'bg-white text-[#1F1A17] shadow-xs' : 'text-slate-500'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <select
            value={filterNeed}
            onChange={(e) => setFilterNeed(e.target.value as 'all' | 'Need' | 'Want')}
            className="rounded-xl border border-orange-200/75 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="all">Needs & Wants</option>
            <option value="Need">Needs Only</option>
            <option value="Want">Wants Only</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] hover:brightness-105"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      {/* List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="ss-card flex flex-col items-center p-12 text-center">
            <ShoppingCart className="h-10 w-10 text-slate-300" />
            <p className="mt-3 font-display text-base font-bold text-[#1F1A17]">No items found</p>
            <p className="mt-1 text-sm text-slate-500">
              Add laptops, appliances, fashion, books, groceries, or any household product.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const meta = getCategoryMeta(item.category);
            const total = item.quantity * item.estimatedUnitPrice;
            const score = calculatePurchaseDecisionScore({
              price: total || null,
              monthlyIncome: snapshot.monthlyIncome || null,
              remainingBudget: snapshot.nonSavingsBudget > 0 ? snapshot.remainingSafeSpend : null,
              needOrWant: item.needOrWant,
              priority: item.priority,
              savingsGoalsProgressPct: goalPct,
            });

            return (
              <div
                key={item.id}
                className={`ss-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${
                  item.purchased ? 'bg-orange-50/55 opacity-80' : 'bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => void updateShoppingItem(item.id, { purchased: !item.purchased })}
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition ${
                      item.purchased
                        ? 'border-[#E85D04] bg-[#FF7A00] text-white'
                        : 'border-orange-300 bg-white text-transparent hover:border-[#FF7A00]'
                    }`}
                    aria-label="Toggle purchased"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className={`font-semibold ${item.purchased ? 'line-through text-slate-500' : 'text-[#1F1A17]'}`}>
                        {item.name}
                      </p>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.bg} ${meta.text}`}>
                        {item.category}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.needOrWant === 'Need'
                            ? 'bg-orange-50 text-[#C2410C]'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {item.needOrWant}
                      </span>
                      {item.isRecurring && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                          <Repeat className="h-2.5 w-2.5" /> Recurring
                        </span>
                      )}
                      {score.isComplete && !item.purchased && (
                        <button
                          type="button"
                          onClick={() => setScoreItem(item)}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            score.verdict === 'BUY NOW'
                              ? 'bg-[#FF7A00] text-white'
                              : score.verdict === 'CONSIDER'
                                ? 'bg-amber-500 text-white'
                                : 'bg-rose-600 text-white'
                          }`}
                        >
                          <Gauge className="h-2.5 w-2.5" />
                          {score.totalScore}/100 · {score.verdict}
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.brandModel ? `${item.brandModel} · ` : ''}
                      Qty {item.quantity} {item.unit} · {item.preferredRetailer}
                      {item.plannedPurchaseDate && (
                        <span className="ml-2 inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" /> {formatDateShort(item.plannedPurchaseDate)}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-orange-100 pt-2.5 sm:justify-end sm:border-0 sm:pt-0">
                  <span className="font-display text-base font-bold text-[#1F1A17] tabular-nums">
                    {formatMoney(total, currency)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {item.productUrl && (
                      <a
                        href={item.productUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open store link"
                        className="rounded-lg border border-orange-200/75 p-1.5 text-slate-500 hover:border-[#FFB000] hover:text-[#E85D04]"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                    <Link
                      to={`/compare?q=${encodeURIComponent(item.name.split(' ')[0])}`}
                      title="Compare prices"
                      className="rounded-lg border border-orange-200/75 p-1.5 text-slate-500 hover:bg-orange-50/55"
                    >
                      <Scale className="h-4 w-4" />
                    </Link>
                    {!item.purchased && (
                      <>
                        <button
                          type="button"
                          onClick={() => openConfirmModal(item)}
                          className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-2.5 py-1.5 text-xs font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] hover:brightness-105"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          Confirm Buy
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleAvoid(item)}
                          title="Skip & record avoided unnecessary purchase"
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Skip
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => void deleteShoppingItem(item.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Universal Product Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Universal Product to Shopping List"
        subtitle="Track laptops, phones, appliances, fashion, books, groceries & recurring essentials"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Product Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Acer Nitro V 15 Laptop"
                className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Brand / Model</label>
              <input
                type="text"
                value={brandModel}
                onChange={(e) => setBrandModel(e.target.value)}
                placeholder="e.g., ANV15-51 · 16GB/512GB"
                className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Category (any custom category allowed)
              </label>
              <input
                type="text"
                list="ss-product-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., Laptops, Pet Supplies, Robotics..."
                className="w-full rounded-xl border border-orange-200/75 px-2.5 py-2 text-xs font-semibold"
              />
              <datalist id="ss-product-categories">
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Need / Want</label>
              <select
                value={needOrWant}
                onChange={(e) => setNeedOrWant(e.target.value as NeedOrWant)}
                className="w-full rounded-xl border border-orange-200/75 px-2.5 py-2 text-xs font-semibold"
              >
                {NEED_OR_WANT_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ShoppingPriority)}
                className="w-full rounded-xl border border-orange-200/75 px-2.5 py-2 text-xs font-semibold"
              >
                {SHOPPING_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Quantity</label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Unit</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Est. Price ({currency})
              </label>
              <input
                type="number"
                min="0"
                required
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Store</label>
              <input
                type="text"
                value={retailer}
                onChange={(e) => setRetailer(e.target.value)}
                placeholder="Amazon India / Flipkart / Croma"
                className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Planned Date</label>
              <input
                type="date"
                value={plannedDate}
                onChange={(e) => setPlannedDate(e.target.value)}
                className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Product Link (optional)</label>
            <input
              type="url"
              value={productUrl}
              onChange={(e) => setProductUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#E85D04]"
            />
            Recurring household purchase (monthly/periodic)
          </label>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border border-orange-200/75 px-4 py-2 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] hover:brightness-105">
              Add Product
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Purchase Modal (separates estimated vs actual confirmed savings!) */}
      <Modal
        open={Boolean(confirmItem)}
        onClose={() => setConfirmItem(null)}
        title="Confirm Actual Purchase"
        subtitle={confirmItem?.name}
      >
        <form onSubmit={handleConfirm} className="space-y-4">
          <p className="rounded-xl bg-orange-50/55 p-3 text-xs text-slate-600">
            Only savings you actually confirm here are counted under <strong>Actual Savings</strong>{' '}
            in the Savings Dashboard.
          </p>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Actual Amount Paid ({currency})
            </label>
            <input
              type="number"
              min="0"
              required
              value={paidPrice}
              onChange={(e) => setPaidPrice(e.target.value)}
              className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Confirmed Discount / Savings ({currency})
            </label>
            <input
              type="number"
              min="0"
              value={confirmedSaved}
              onChange={(e) => setConfirmedSaved(e.target.value)}
              className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Store Purchased From</label>
            <input
              type="text"
              value={paidMerchant}
              onChange={(e) => setPaidMerchant(e.target.value)}
              className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setConfirmItem(null)} className="rounded-xl border border-orange-200/75 px-4 py-2 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] hover:brightness-105">
              Confirm & Log Expense
            </button>
          </div>
        </form>
      </Modal>

      {scoreItem && (
        <DecisionScoreModal
          open={Boolean(scoreItem)}
          onClose={() => setScoreItem(null)}
          initialName={scoreItem.name}
          initialPrice={scoreItem.quantity * scoreItem.estimatedUnitPrice}
          initialNeedOrWant={scoreItem.needOrWant}
          initialPriority={scoreItem.priority}
          initialVerified={false}
        />
      )}
    </div>
  );
}
