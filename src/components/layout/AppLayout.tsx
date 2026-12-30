import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Bot,
  LayoutDashboard,
  Menu,
  PackageSearch,
  Receipt,
  Scale,
  Search,
  Settings,
  ShoppingCart,
  Sparkles,
  X,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import type { CurrencyCode } from '../../types';
import { GlowingAiCore, GlowParticles } from '../ui/Motion3D';
import { SyncBadge } from '../ui/StatusBadge';
import { ToastStack } from '../ui/Toast';

const NAV_ITEMS = [
  { to: '/search', label: 'Universal Search', shortLabel: 'Search', icon: Search },
  { to: '/products', label: 'Explore Products', shortLabel: 'Explore', icon: PackageSearch },
  { to: '/compare', label: 'Price Comparison', shortLabel: 'Compare', icon: Scale },
  { to: '/shopping', label: 'Smart Shopping List', shortLabel: 'List', icon: ShoppingCart },
  { to: '/assistant', label: 'AI Assistant', shortLabel: 'AI', icon: Bot },
  { to: '/expenses', label: 'Expense Tracker', shortLabel: 'Expenses', icon: Receipt },
  { to: '/analytics', label: 'Savings Analytics', shortLabel: 'Savings', icon: BarChart3 },
  { to: '/settings', label: 'Budget Settings', shortLabel: 'Settings', icon: Settings },
  { to: '/dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard },
];

const MOBILE_BAR = [NAV_ITEMS[0], NAV_ITEMS[1], NAV_ITEMS[2], NAV_ITEMS[3], NAV_ITEMS[4]];

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': {
    title: 'Family Budget Dashboard',
    subtitle: 'Financial intelligence command center · real-time health & alerts',
  },
  '/search': {
    title: 'Universal Product Search',
    subtitle: 'Search any product, brand or model with instant INR price comparison',
  },
  '/products': {
    title: 'Explore Products',
    subtitle: 'Universal catalogue across mobiles, laptops, fashion, appliances & more',
  },
  '/compare': {
    title: 'Product Price Comparison',
    subtitle: 'Compare Amazon India, Flipkart, Myntra, Croma & verified manual entries',
  },
  '/shopping': {
    title: 'Smart Shopping List',
    subtitle: 'Manage planned buys, priorities & confirmed savings in one place',
  },
  '/assistant': {
    title: 'AI Shopping Assistant',
    subtitle: 'Decision Intelligence copilot powered by Gemini AI',
  },
  '/expenses': {
    title: 'Expense Tracker',
    subtitle: 'Track custom categories, recurring bills, income balance & CSV export',
  },
  '/analytics': {
    title: 'Savings Analytics',
    subtitle: 'Confirmed vs potential savings, avoided impulse buys & goal forecasts',
  },
  '/settings': {
    title: 'Household Budget Settings',
    subtitle: 'Configure monthly income, currency, family members & sample data',
  },
};

export function AppLayout() {
  const { currency, setCurrency, syncMode, shoppingItems } = useAppData();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const pendingCount = shoppingItems.filter((i) => !i.purchased).length;
  const isCinematicShowcase = location.pathname === '/search' || location.pathname === '/assistant';
  const pageMeta = PAGE_TITLES[location.pathname] ?? {
    title: 'SmartSpend AI',
    subtitle: 'Intelligent Family Spending Assistant',
  };

  const renderBrand = () => (
    <NavLink to="/search" className="inline-flex items-center gap-2.5">
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF7A00] via-[#E85D04] to-[#FFB000] shadow-[0_6px_18px_-4px_rgba(255,122,0,0.65)]">
        <Sparkles className="h-4.5 w-4.5 text-white" />
      </div>
      <div className="leading-tight">
        <span className="font-display text-[17px] font-extrabold tracking-tight text-white">
          SmartSpend <span className="text-[#FFB000]">AI</span>
        </span>
        <span className="block text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400">
          Decision Intelligence
        </span>
      </div>
    </NavLink>
  );

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
              isActive
                ? 'bg-gradient-to-r from-[#FF7A00]/90 to-[#E85D04]/85 text-white shadow-[0_10px_24px_-6px_rgba(255,122,0,0.75)]'
                : 'text-slate-300 hover:bg-white/8 hover:text-white'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-[18px] w-[18px] transition ${
                    isActive ? 'text-[#FFB000]' : 'text-slate-400 group-hover:text-[#FFB000]'
                  }`}
                />
                {label}
              </span>
              {to === '/shopping' && pendingCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    isActive ? 'bg-white text-[#1C130C]' : 'bg-[#FF7A00] text-white'
                  }`}
                >
                  {pendingCount}
                </span>
              )}
              {to === '/assistant' && (
                <span className="h-2 w-2 rounded-full bg-[#FFB000] shadow-[0_0_10px_#FFB000]" />
              )}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div
      className={`min-h-screen ${
        isCinematicShowcase ? 'bg-[#040406] text-white' : 'ss-ambient-canvas text-[#1C130C]'
      }`}
    >
      {/* Futuristic Midnight Navy Glass Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-hidden bg-[#1C130C] text-white shadow-[8px_0_40px_-20px_rgba(16,22,41,0.55)] lg:flex">
        <div className="pointer-events-none absolute -right-16 top-12 h-56 w-56 rounded-full bg-[#E85D04]/22 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 bottom-12 h-56 w-56 rounded-full bg-[#FFB000]/14 blur-3xl" />
        <GlowParticles count={8} />

        <div className="relative flex h-16 items-center border-b border-white/10 px-5">
          {renderBrand()}
        </div>

        <div className="relative flex-1 overflow-y-auto px-3 py-5">
          <p className="mb-2.5 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
            Command Center
          </p>
          {renderNavLinks()}

          <div className="relative mt-6 overflow-hidden rounded-2xl border border-[#FFB000]/25 bg-white/5 p-4 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <GlowingAiCore size="sm" />
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFB000]">
                  AI Copilot
                </p>
                <p className="text-[11px] text-slate-300">Ask before you buy</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/assistant')}
              className="btn-electric mt-3 w-full rounded-xl px-3 py-2 text-xs font-bold"
            >
              Launch Assistant
            </button>
          </div>
        </div>

        <div className="relative border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/5 px-3 py-2.5 text-center backdrop-blur-sm">
            <p className="text-[11px] font-semibold text-[#FFCA66]">Open Access Mode</p>
            <p className="text-[10px] text-slate-400">No login required · Data saved locally</p>
          </div>
        </div>
      </aside>

      {/* Mobile Slide-Out Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#1C130C]/60 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="relative flex h-full w-72 flex-col bg-[#1C130C] p-4 text-white shadow-2xl"
            >
              <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-3">
                {renderBrand()}
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {renderNavLinks(() => setMobileOpen(false))}
              </div>
              <div className="mt-4 rounded-xl bg-white/5 px-3 py-2 text-center text-[11px] text-slate-300">
                Open Access · No login required
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Stage */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {isCinematicShowcase ? (
          <>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="fixed left-4 top-4 z-40 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#FFB000]/30 bg-[#1A050D]/65 text-white shadow-lg backdrop-blur-md transition hover:border-[#FFB000]/70 hover:bg-[#3A0718]/80 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <main className="relative w-full flex-1 p-0">
              <Outlet />
            </main>
          </>
        ) : (
          <>
            <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#FF7A00]/12 bg-[#FFF9F2]/88 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open navigation menu"
                  className="rounded-lg p-2 text-[#1C130C] hover:bg-[#FF7A00]/10 lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="truncate font-display text-base font-extrabold text-[#1C130C] sm:text-lg">
                    {pageMeta.title}
                  </h1>
                  <p className="hidden truncate text-xs text-slate-500 sm:block">{pageMeta.subtitle}</p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                <div className="hidden sm:block">
                  <SyncBadge mode={syncMode} />
                </div>
                <label className="sr-only" htmlFor="currency-select">
                  Currency
                </label>
                <select
                  id="currency-select"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="rounded-xl border border-[#FF7A00]/20 bg-white/90 px-2.5 py-1.5 text-xs font-bold text-[#1C130C] shadow-xs"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
                <button
                  type="button"
                  onClick={() => navigate('/assistant')}
                  className="btn-electric hidden items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold sm:inline-flex"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Ask AI
                </button>
              </div>
            </header>

            <main className="perspective-1000 relative mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-10">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 12, rotateX: 1.5 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: 'top center' }}
              >
                <Outlet />
              </motion.div>
            </main>
          </>
        )}
      </div>

      {/* Mobile Glass Bottom Nav (hidden on full-screen cinematic 3D showcase) */}
      {!isCinematicShowcase && (
        <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#FF7A00]/15 bg-[#FFF9F2]/95 px-1 py-1.5 backdrop-blur-xl lg:hidden">
          {MOBILE_BAR.map(({ to, shortLabel, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-bold transition ${
                  isActive ? 'text-[#FF7A00]' : 'text-slate-500'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px]" />
              <span>{shortLabel}</span>
            </NavLink>
          ))}
        </nav>
      )}

      <ToastStack />
    </div>
  );
}
