import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Repeat, Search, Trash2 } from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { useAppData } from '../context/AppDataContext';
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  exportExpensesToCsv,
  formatDateShort,
  formatMoney,
  getCategoryMeta,
  todayIsoDate,
} from '../lib/format';
import type { Expense, ExpenseCategory, PaymentMethod } from '../types';

export function ExpensesPage() {
  const { household, expenses, currency, selectedMonth, addExpense, updateExpense, deleteExpense, notify } =
    useAppData();

  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [scope, setScope] = useState<'month' | 'all'>('month');
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Electronics');
  const [amount, setAmount] = useState('');
  const [spentAt, setSpentAt] = useState(todayIsoDate());
  const [merchant, setMerchant] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [familyMember, setFamilyMember] = useState(household.familyMembers[0] || 'Ananya');
  const [savedAmount, setSavedAmount] = useState('0');
  const [savingsConfirmed, setSavingsConfirmed] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [notes, setNotes] = useState('');

  const memberOptions = household.familyMembers?.length
    ? household.familyMembers
    : ['Ananya', 'Rohan', 'Maya', 'Aarav'];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = expenses.filter((e) => {
      if (scope === 'month' && !e.spentAt.startsWith(selectedMonth)) return false;
      if (filterCategory !== 'All' && e.category !== filterCategory) return false;
      if (
        q &&
        !e.title.toLowerCase().includes(q) &&
        !e.merchant.toLowerCase().includes(q) &&
        !e.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) =>
      sortBy === 'amount' ? b.amount - a.amount : b.spentAt.localeCompare(a.spentAt)
    );
  }, [expenses, scope, selectedMonth, filterCategory, search, sortBy]);

  const totalOutflow = filtered
    .filter((e) => e.category !== 'Savings')
    .reduce((s, e) => s + e.amount, 0);
  const confirmedSaved = filtered
    .filter((e) => e.savingsConfirmed !== false)
    .reduce((s, e) => s + (e.savedAmount ?? 0), 0);
  const monthlyIncome = household.monthlyIncome;

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setCategory('Electronics');
    setAmount('');
    setSpentAt(todayIsoDate());
    setMerchant('');
    setPaymentMethod('UPI');
    setFamilyMember(memberOptions[0]);
    setSavedAmount('0');
    setSavingsConfirmed(false);
    setIsRecurring(false);
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (exp: Expense) => {
    setEditing(exp);
    setTitle(exp.title);
    setCategory(exp.category);
    setAmount(String(exp.amount));
    setSpentAt(exp.spentAt);
    setMerchant(exp.merchant);
    setPaymentMethod(exp.paymentMethod);
    setFamilyMember(exp.familyMember);
    setSavedAmount(String(exp.savedAmount ?? 0));
    setSavingsConfirmed(Boolean(exp.savingsConfirmed));
    setIsRecurring(exp.isRecurring);
    setNotes(exp.notes ?? '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!title.trim() || !Number.isFinite(amt) || amt <= 0) return;
    const payload = {
      title: title.trim(),
      category,
      amount: amt,
      spentAt,
      merchant: merchant.trim() || 'General',
      paymentMethod,
      familyMember,
      isRecurring,
      savedAmount: Math.max(0, Number(savedAmount) || 0),
      savingsConfirmed,
      notes: notes.trim() || undefined,
    };
    if (editing) await updateExpense(editing.id, payload);
    else await addExpense(payload);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="ss-card p-4">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Monthly Income</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#1F1A17] tabular-nums">
            {formatMoney(monthlyIncome, currency)}
          </p>
        </div>
        <div className="ss-card p-4">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Filtered Spending</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#1F1A17] tabular-nums">
            {formatMoney(totalOutflow, currency)}
          </p>
          <p className="text-xs text-slate-500">{filtered.length} entries</p>
        </div>
        <div className="ss-card p-4">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Net After Spend</p>
          <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${monthlyIncome - totalOutflow >= 0 ? 'text-[#C2410C]' : 'text-rose-600'}`}>
            {formatMoney(monthlyIncome - totalOutflow, currency)}
          </p>
        </div>
        <div className="ss-card p-4">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Confirmed Discounts</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#C2410C] tabular-nums">
            {formatMoney(confirmedSaved, currency)}
          </p>
        </div>
      </div>

      <div className="ss-card flex flex-col gap-3 p-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, store, category…"
              className="w-full rounded-xl border border-orange-200/75 bg-orange-50/55 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <div className="inline-flex rounded-xl bg-orange-100/60 p-1 text-xs font-semibold">
            <button type="button" onClick={() => setScope('month')} className={`rounded-lg px-3 py-1.5 ${scope === 'month' ? 'bg-white text-[#1F1A17] shadow-xs' : 'text-slate-500'}`}>
              This Month
            </button>
            <button type="button" onClick={() => setScope('all')} className={`rounded-lg px-3 py-1.5 ${scope === 'all' ? 'bg-white text-[#1F1A17] shadow-xs' : 'text-slate-500'}`}>
              All History
            </button>
          </div>
          <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="rounded-xl border border-orange-200/75 bg-white px-3 py-2 text-xs font-semibold">
            <option value="All">All Categories</option>
            {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'date' | 'amount')} className="rounded-xl border border-orange-200/75 bg-white px-3 py-2 text-xs font-semibold">
            <option value="date">Newest</option>
            <option value="amount">Highest Amount</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              exportExpensesToCsv(filtered, currency);
              notify(`Exported ${filtered.length} rows to CSV`, 'info');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200/75 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-orange-50/55"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] hover:brightness-105"
          >
            <Plus className="h-4 w-4" /> Add Expense
          </button>
        </div>
      </div>

      <div className="ss-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="bg-orange-50/55 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Description</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-100">
              {filtered.map((exp) => {
                const meta = getCategoryMeta(exp.category);
                return (
                  <tr key={exp.id} className="hover:bg-orange-50/55">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#1F1A17]">{exp.title}</span>
                        {exp.isRecurring && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                            <Repeat className="h-2.5 w-2.5" /> Recurring
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">{exp.merchant}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.bg} ${meta.text}`}>
                        {exp.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{exp.paymentMethod}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">{exp.familyMember}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDateShort(exp.spentAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-bold text-[#1F1A17] tabular-nums">{formatMoney(exp.amount, currency)}</span>
                      {exp.savedAmount ? (
                        <span className="block text-[10px] font-semibold text-[#E85D04]">
                          {exp.savingsConfirmed !== false ? 'Confirmed' : 'Est.'} saved {formatMoney(exp.savedAmount, currency)}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button type="button" onClick={() => openEdit(exp)} className="rounded-lg p-1.5 text-slate-400 hover:bg-orange-100/60 hover:text-[#1F1A17]">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => void deleteExpense(exp.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Expense' : 'Log Expense'}>
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold">Title</label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Category (custom allowed)</label>
              <input
                type="text"
                list="ss-expense-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., Electronics, Pet Care, Custom..."
                className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm"
              />
              <datalist id="ss-expense-categories">
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Amount ({currency})</label>
              <input type="number" required min="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm tabular-nums" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Date</label>
              <input type="date" required value={spentAt} onChange={(e) => setSpentAt(e.target.value)} className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Store / Merchant</label>
              <input type="text" value={merchant} onChange={(e) => setMerchant(e.target.value)} className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)} className="rounded-xl border border-orange-200/75 px-2.5 py-2 text-xs font-semibold">
              {PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
            </select>
            <select value={familyMember} onChange={(e) => setFamilyMember(e.target.value)} className="rounded-xl border border-orange-200/75 px-2.5 py-2 text-xs font-semibold">
              {memberOptions.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <input type="number" min="0" value={savedAmount} onChange={(e) => setSavedAmount(e.target.value)} placeholder="Saved" className="rounded-xl border border-orange-200/75 px-3 py-2 text-sm tabular-nums" />
          </div>
          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)} className="h-4 w-4 rounded text-[#E85D04]" />
              Recurring bill/subscription
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={savingsConfirmed} onChange={(e) => setSavingsConfirmed(e.target.checked)} className="h-4 w-4 rounded text-[#E85D04]" />
              Discount confirmed on bill
            </label>
          </div>
          <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-orange-200/75 px-4 py-2 text-sm font-semibold">Cancel</button>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)]">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
