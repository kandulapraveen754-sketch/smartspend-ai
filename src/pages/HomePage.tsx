import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Database,
  Gauge,
  PackageSearch,
  Scale,
  Search,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import {
  FloatingCoin3D,
  FloatingCreditCard3D,
  GlowParticles,
  ShoppingBasket3D,
} from '../components/ui/Motion3D';
import { UniversalProductCard } from '../components/ui/UniversalProductCard';
import { getCatalogFacets } from '../lib/api';
import { DEMO_PRODUCT_CATALOG } from '../lib/demoData';
import { PRODUCT_CATEGORIES, SUPPORTED_RETAILERS } from '../lib/format';
import type { CatalogFacets } from '../types';

const QUICK_TAGS = [
  'Samsung Galaxy S24',
  'Acer Nitro laptop',
  'iPhone 15',
  'Nike shoes',
  'LG television',
  'Kitchen mixer',
];

const DEMO_STEPS = [
  { step: '01', title: 'Search Any Product', desc: 'Find mobiles, laptops, appliances, fashion, books, or groceries.', path: '/search' },
  { step: '02', title: 'Compare Stores', desc: 'Side-by-side Amazon India, Flipkart, Myntra, Croma & Reliance Digital.', path: '/compare' },
  { step: '03', title: 'Budget & Decision Score', desc: 'Transparent 0–100 score against your monthly income & goals.', path: '/dashboard' },
  { step: '04', title: 'Get AI Advice', desc: 'Structured BUY NOW / CONSIDER / WAIT verdict powered by Gemini AI.', path: '/assistant' },
];

export function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [facets, setFacets] = useState<CatalogFacets | null>(null);

  useEffect(() => {
    void getCatalogFacets().then(setFacets);
  }, []);

  const featured = DEMO_PRODUCT_CATALOG.slice(0, 6);
  const categoryChips =
    facets && facets.categories.length > 0
      ? facets.categories.slice(0, 20).map((c) => ({ label: c.name, value: c.slug || c.name, count: c.count }))
      : PRODUCT_CATEGORIES.map((c) => ({ label: c, value: c, count: null as number | null }));

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  return (
    <div className="min-h-screen bg-[#FFF9F2] text-[#1F1A17]">
      {/* Simple Sticky Navbar (No Login / Account Buttons) */}
      <header className="sticky top-0 z-30 border-b border-orange-200/75 bg-[#FFF9F2]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <Link to="/search" className="hover:text-[#1F1A17]">
              Search Products
            </Link>
            <Link to="/compare" className="hover:text-[#1F1A17]">
              Compare Prices
            </Link>
            <Link to="/assistant" className="hover:text-[#1F1A17]">
              AI Advisor
            </Link>
            <Link to="/shopping" className="hover:text-[#1F1A17]">
              Shopping List
            </Link>
          </nav>

          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] shadow-xs transition hover:brightness-105"
          >
            Budget Dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Hero with Prominent Universal Search */}
      <section className="relative overflow-hidden bg-[#1C130C] text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-[440px] w-[440px] rounded-full bg-[#E85D04]/32 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-24 left-6 h-[380px] w-[380px] rounded-full bg-[#FF7A00]/28 blur-[100px]" />
        <div className="pointer-events-none absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 rounded-full bg-[#FFB000]/16 blur-[90px]" />
        <GlowParticles count={16} />

        <div className="pointer-events-none absolute left-8 top-28 hidden xl:block">
          <FloatingCoin3D symbol="₹" size="lg" />
        </div>
        <div className="pointer-events-none absolute bottom-16 left-20 hidden xl:block">
          <ShoppingBasket3D />
        </div>
        <div className="pointer-events-none absolute right-10 top-24 hidden xl:block">
          <FloatingCreditCard3D />
        </div>
        <div className="pointer-events-none absolute bottom-20 right-24 hidden xl:block">
          <FloatingCoin3D symbol="%" size="md" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#FFB000]/40 bg-[#FF7A00]/10 px-3.5 py-1 text-xs font-semibold text-[#FFCA66]">
              <Database className="h-3.5 w-3.5" />
              {facets && facets.totalProducts > 0
                ? `${facets.totalProducts.toLocaleString('en-IN')} indexed listings · ${facets.totalOffers.toLocaleString('en-IN')} offers`
                : 'Open-Access Catalog Engine · 0 indexed rows yet · Demo preview'}
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl">
              Compare every purchase.{' '}
              <span className="text-grad-savings">Protect every rupee.</span>
            </h1>
            <p className="mt-4 text-base text-slate-300 sm:text-lg">
              Search any product across India, compare Amazon &amp; Flipkart prices side by side,
              check affordability against your budget, and get clear AI{' '}
              <strong className="text-white">BUY NOW / WAIT</strong> advice — no login needed.
            </p>

            {/* Universal Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search any product, brand or model..."
                  className="w-full rounded-xl py-3 pl-11 pr-3 text-sm text-[#1F1A17] placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="btn-electric inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold"
              >
                <PackageSearch className="h-4 w-4" />
                Search &amp; Compare
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="text-slate-400">Popular:</span>
              {QUICK_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => navigate(`/search?q=${encodeURIComponent(tag)}`)}
                  className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-medium text-slate-200 transition hover:border-[#FF7A00]/50 hover:brightness-105/20"
                >
                  {tag}
                </button>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#FFB000]" />
                No Sign-Up Required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#FFB000]" />
                Amazon &amp; Flipkart Price Comparison
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#FFB000]" />
                Gemini AI Decision Engine
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Retailers Strip */}
      <div className="border-b border-orange-200/75 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-7 gap-y-2 px-4 py-4 text-xs font-semibold text-slate-500 sm:px-6 lg:px-8">
          <span className="uppercase tracking-wider text-slate-400">Comparison platforms:</span>
          {SUPPORTED_RETAILERS.slice(0, 6).map((r) => (
            <span key={r} className="text-[#1F1A17]">
              {r}
            </span>
          ))}
        </div>
      </div>

      {/* Category Grid */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#1F1A17]">
              Shop &amp; Budget Across Every Category
            </h2>
            <p className="text-sm text-slate-500">All household, personal &amp; tech categories</p>
          </div>
          <Link to="/products" className="text-sm font-semibold text-[#E85D04] hover:underline">
            Explore All →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-10">
          {categoryChips.map((cat) => (
            <Link
              key={cat.value}
              to={`/search?category=${encodeURIComponent(cat.value)}`}
              className="rounded-xl border border-orange-200/75 bg-white px-3 py-3 text-center text-xs font-semibold text-[#1F1A17] shadow-xs transition hover:-translate-y-0.5 hover:border-[#FF7A00] hover:bg-orange-50 hover:text-[#E85D04]"
            >
              <span className="block">{cat.label}</span>
              {cat.count !== null && (
                <span className="mt-0.5 block text-[10px] font-medium text-[#C2410C] tabular-nums">
                  {cat.count.toLocaleString('en-IN')}
                </span>
              )}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Text-Only Sample Comparisons */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-2xl font-bold text-[#1F1A17]">
                Price Comparison Preview
              </h2>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                Demo data
              </span>
            </div>
            <p className="text-sm text-slate-500">
              Clean text-only comparison cards — search above for live Indian marketplace listings
            </p>
          </div>
          <Link
            to="/compare"
            className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200/75 bg-white px-4 py-2 text-xs font-semibold text-[#1F1A17] hover:bg-orange-50/55"
          >
            <Scale className="h-4 w-4 text-[#E85D04]" />
            Compare All Products
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => (
            <UniversalProductCard
              key={p.id}
              product={p}
              currency="INR"
              onCompare={() => navigate(`/compare?q=${encodeURIComponent(p.brand ?? p.title)}`)}
              onAddToList={() => navigate('/shopping')}
              onAskAi={() =>
                navigate(
                  `/assistant?q=${encodeURIComponent(`Should I buy ${p.title} at ₹${p.bestPrice}?`)}`
                )
              }
            />
          ))}
        </div>
      </section>

      {/* End-to-End Flow + AI Recommendation Highlight */}
      <section className="border-y border-orange-200/75 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-[#E85D04]">
              Open Hackathon Workflow
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#1F1A17]">
              Search → Compare → AI Recommendation
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {DEMO_STEPS.map((s) => (
              <Link
                key={s.step}
                to={s.path}
                className="rounded-2xl border border-orange-200/75 bg-[#FFF9F2] p-5 text-left transition hover:border-[#FF7A00] hover:bg-white"
              >
                <span className="font-display text-2xl font-extrabold text-[#E85D04]">{s.step}</span>
                <h3 className="mt-2 font-display text-base font-bold text-[#1F1A17]">{s.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{s.desc}</p>
              </Link>
            ))}
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <div className="flex items-start gap-3 rounded-2xl bg-[#1F1A17] p-5 text-white">
              <Gauge className="h-6 w-6 shrink-0 text-[#FFB000]" />
              <div>
                <h4 className="font-display text-sm font-bold">Transparent 0–100 Score</h4>
                <p className="mt-1 text-xs text-slate-300">
                  Evaluates budget fit, necessity, verified price, income impact, goals &amp; urgency.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl bg-[#1F1A17] p-5 text-white">
              <Bot className="h-6 w-6 shrink-0 text-[#FFB000]" />
              <div>
                <h4 className="font-display text-sm font-bold">Gemini AI Advisor</h4>
                <p className="mt-1 text-xs text-slate-300">
                  Returns structured BUY NOW / CONSIDER / WAIT advice grounded in your budget.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl bg-[#1F1A17] p-5 text-white">
              <TrendingUp className="h-6 w-6 shrink-0 text-[#FFB000]" />
              <div>
                <h4 className="font-display text-sm font-bold">Honest Savings Tracking</h4>
                <p className="mt-1 text-xs text-slate-300">
                  Separates potential comparison spreads from confirmed purchases and avoided buys.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 py-14 text-center sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-[#1C130C] via-[#2b1406] to-[#7c2d12] px-6 py-12 text-white shadow-xl">
          <ShoppingBag className="mx-auto h-10 w-10 text-[#FFB000]" />
          <h2 className="mt-4 font-display text-3xl font-bold sm:text-4xl">
            Ask AI before your next big purchase
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">
            Search any product, compare real store prices, and check the impact on your family
            budget instantly — zero accounts or passwords required.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/search"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-6 py-3 shadow-[0_10px_26px_-8px_rgba(255,122,0,0.55)] text-sm font-bold text-white transition hover:brightness-105"
            >
              Search Products Now
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/assistant"
              className="rounded-xl border border-white/25 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              Open AI Advisor
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-orange-200/75 bg-white py-6 text-center text-xs text-slate-500">
        SmartSpend AI – Intelligent Family Spending Assistant · Decision Intelligence · Open Access
      </footer>
    </div>
  );
}
