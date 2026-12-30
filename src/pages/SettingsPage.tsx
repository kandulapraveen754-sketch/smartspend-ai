import React, { useState } from 'react';
import { Database, RefreshCw, Save, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { isSupabaseConfigured, supabaseUrl } from '../lib/supabase';
import type { CurrencyCode, Profile } from '../types';

export function SettingsPage() {
  const { household, updateHousehold, currency, setCurrency, loadSampleData, isDataLoading, notify } =
    useAppData();

  const [householdName, setHouseholdName] = useState(household.householdName);
  const [householdSize, setHouseholdSize] = useState(String(household.householdSize));
  const [monthlyIncome, setMonthlyIncome] = useState(String(household.monthlyIncome));
  const [roleLabel, setRoleLabel] = useState<Profile['roleLabel']>(household.roleLabel);
  const [membersText, setMembersText] = useState(household.familyMembers.join(', '));

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const members = membersText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    updateHousehold({
      householdName: householdName.trim() || 'My Family',
      householdSize: Math.max(1, Number(householdSize) || 1),
      monthlyIncome: Math.max(0, Number(monthlyIncome) || 0),
      roleLabel,
      currency,
      familyMembers: members.length ? members : ['Family'],
    });
    notify('Household budget baseline saved');
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form onSubmit={handleSave} className="ss-card space-y-5 p-6 lg:col-span-8">
        <div className="flex items-center gap-2.5 border-b border-orange-100 pb-4">
          <SlidersHorizontal className="h-5 w-5 text-[#E85D04]" />
          <div>
            <h2 className="font-display text-base font-bold text-[#1F1A17]">
              Household Budget Baseline
            </h2>
            <p className="text-xs text-slate-500">
              Used by the Decision Score engine and Gemini AI affordability checks (stored locally
              in your browser)
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Household Name</label>
            <input
              type="text"
              value={householdName}
              onChange={(e) => setHouseholdName(e.target.value)}
              className="w-full rounded-xl border border-orange-200/75 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Primary Role</label>
            <select
              value={roleLabel}
              onChange={(e) => setRoleLabel(e.target.value as Profile['roleLabel'])}
              className="w-full rounded-xl border border-orange-200/75 px-3 py-2.5 text-sm"
            >
              <option value="Parent">Parent</option>
              <option value="Professional">Working Professional</option>
              <option value="Student">Student</option>
              <option value="Family Admin">Family Admin</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Monthly Income ({currency})
            </label>
            <input
              type="number"
              min="0"
              value={monthlyIncome}
              onChange={(e) => setMonthlyIncome(e.target.value)}
              className="w-full rounded-xl border border-orange-200/75 px-3.5 py-2.5 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Household Size</label>
            <input
              type="number"
              min="1"
              max="20"
              value={householdSize}
              onChange={(e) => setHouseholdSize(e.target.value)}
              className="w-full rounded-xl border border-orange-200/75 px-3.5 py-2.5 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full rounded-xl border border-orange-200/75 px-3 py-2.5 text-sm font-semibold"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Family Members (comma-separated)
          </label>
          <input
            type="text"
            value={membersText}
            onChange={(e) => setMembersText(e.target.value)}
            placeholder="Ananya, Rohan, Maya, Aarav"
            className="w-full rounded-xl border border-orange-200/75 px-3.5 py-2.5 text-sm"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] transition hover:brightness-105"
        >
          <Save className="h-4 w-4" />
          Save Settings
        </button>
      </form>

      <aside className="space-y-4 lg:col-span-4">
        <div className="ss-card p-5">
          <div className="flex items-center gap-2 text-[#1F1A17]">
            <ShieldCheck className="h-5 w-5 text-[#E85D04]" />
            <h3 className="font-display text-sm font-bold">Architecture &amp; APIs</h3>
          </div>
          <div className="mt-3 space-y-2 text-xs text-slate-600">
            <p>
              <strong>Access Mode:</strong> Open hackathon mode — no login or account required.
            </p>
            <p className="break-all">
              <strong>Supabase URL:</strong> {isSupabaseConfigured ? supabaseUrl : 'Not configured'}
            </p>
            <p>
              <strong>Security:</strong> Only the publishable key is used in the browser. SerpApi
              and Gemini API keys remain strictly server-side inside Supabase Edge Function secrets.
            </p>
          </div>
        </div>

        <div className="ss-card p-5">
          <div className="flex items-center gap-2 text-[#1F1A17]">
            <Database className="h-5 w-5 text-orange-600" />
            <h3 className="font-display text-sm font-bold">Sample Dataset</h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Reset local budgets, INR expenses, shopping list items, and savings goals to the
            default multi-category sample dataset.
          </p>
          <button
            type="button"
            disabled={isDataLoading}
            onClick={() => void loadSampleData()}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F1A17] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#E85D04] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isDataLoading ? 'animate-spin' : ''}`} />
            Reset Sample Data
          </button>
        </div>
      </aside>
    </div>
  );
}
