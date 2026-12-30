import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bell,
  Cpu,
  ExternalLink,
  Gauge,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { DecisionScoreModal } from '../components/ui/DecisionScoreModal';
import { TiltCard3D } from '../components/ui/Motion3D';
import { Modal } from '../components/ui/Modal';
import { useAppData } from '../context/AppDataContext';
import { invokeMarketplaceCompare, type MarketplaceCompareResult } from '../lib/api';
import { SAMPLE_EXPLORE_CATALOG } from '../lib/sampleCatalog';
import {
  PRODUCT_CATEGORIES,
  SUPPORTED_RETAILERS,
  buildStoreSearchUrl,
  formatMoney,
  getCategoryMeta,
} from '../lib/format';
import type { ComparedProduct, PriceCompareResponse } from '../types';

export function PriceComparePage() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const { household, currency, addShoppingItem, priceAlerts, addPriceAlert, deletePriceAlert, notify } =
    useAppData();

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<PriceCompareResponse | null>(null);
  const [mktResult, setMktResult] = useState<MarketplaceCompareResult | null>(null);
  const [scoreProduct, setScoreProduct] = useState<ComparedProduct | null>(null);

  // Manual verified price comparison modal
  const [manualOpen, setManualOpen] = useState(false);
  const [mName, setMName] = useState('');
  const [mStoreA, setMStoreA] = useState('Amazon India');
  const [mPriceA, setMPriceA] = useState('');
  const [mStoreB, setMStoreB] = useState('Flipkart');
  const [mPriceB, setMPriceB] = useState('');
  const [mStoreC, setMStoreC] = useState('Croma');
  const [mPriceC, setMPriceC] = useState('');
  const [manualProducts, setManualProducts] = useState<ComparedProduct[]>([]);

  const runSearch = useCallback(async (q: string, cat: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setMktResult(null);
      setResponse(null);
      return;
    }
    setLoading(true);
    try {
      const mkt = await invokeMarketplaceCompare(trimmed);
      setMktResult(mkt);
      const isLive = mkt.products.length > 0 && mkt.overallStatus === 'Live API Connected';
      // Graceful fallback to clearly labeled sample items ONLY when live APIs return no rows / fail
      const fallbackSamples = !isLive
        ? SAMPLE_EXPLORE_CATALOG.filter((p) => {
            if (cat !== 'All' && p.category !== cat) return false;
            return `${p.title} ${p.brand ?? ''} ${p.category}`.toLowerCase().includes(trimmed.toLowerCase());
          }).slice(0, 12)
        : [];

      setResponse({
        query: trimmed,
        provider: isLive
          ? mkt.usedSupplemental
            ? 'Live via SerpApi Google Shopping (India)'
            : 'Official Amazon India & Flipkart APIs'
          : 'Sample Data Mode (Fallback)',
        mode: isLive ? 'live' : 'demo',
        transport: 'edge-function',
        isLiveData: isLive,
        errorCode:
          mkt.overallStatus === 'API Authentication Error'
            ? 'INVALID_SERPAPI_KEY'
            : mkt.overallStatus === 'Live Prices Unavailable'
              ? 'PROVIDER_ERROR'
              : undefined,
        errorMessage: !isLive ? mkt.note : undefined,
        fetchedAt: new Date().toISOString(),
        products: isLive ? mkt.products : fallbackSamples,
        totalResults: isLive ? mkt.products.length : fallbackSamples.length,
        page: 1,
        pageSize: 50,
        availableBrands: [],
        availableCategories: [],
        supportedRetailers: SUPPORTED_RETAILERS,
        note: isLive ? mkt.note : `Graceful fallback to Sample Data Mode: ${mkt.note}`,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialQuery.trim()) {
      void runSearch(initialQuery, 'All');
    }
  }, [initialQuery, runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(query, selectedCategory);
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    const rawOffers = [
      { retailer: mStoreA, price: Number(mPriceA) },
      { retailer: mStoreB, price: Number(mPriceB) },
      { retailer: mStoreC, price: Number(mPriceC) },
    ].filter((o) => o.retailer.trim() && o.price > 0);

    if (!mName.trim() || rawOffers.length === 0) return;

    rawOffers.sort((a, b) => a.price - b.price);
    const best = rawOffers[0];
    const high = rawOffers[rawOffers.length - 1];
    const diff = Math.max(0, high.price - best.price);

    const entry: ComparedProduct = {
      id: `manual-${Date.now()}`,
      name: mName.trim(),
      brand: 'Manual Verified Entry',
      title: mName.trim(),
      currency: 'INR',
      dataProvider: 'user-manual',
      verificationStatus: 'manual',
      lastUpdatedAt: new Date().toISOString(),
      model: 'User-entered live quotes',
      category: 'Electronics',
      expenseCategory: 'Electronics',
      unitSize: `${rawOffers.length} stores checked`,
      imageAccent: 'from-[#FF7A00] to-[#1C130C]',
      description: 'Verified manually by you from authorized retailer websites.',
      specs: ['User-Verified Quotes'],
      isDemoData: false,
      dataSourceLabel: 'User-verified manual entry',
      priceTrend: 'unknown',
      recommendation: `Lowest entered price is ${formatMoney(best.price, currency)} at ${best.retailer}.`,
      bestPrice: best.price,
      highestPrice: high.price,
      potentialSavings: diff,
      savingsPercent: high.price > 0 ? Math.round((diff / high.price) * 100) : 0,
      bestRetailer: best.retailer,
      offers: rawOffers.map((o, idx) => ({
        retailer: o.retailer,
        price: o.price,
        inStock: true,
        deliveryInfo: 'Check store checkout',
        seller: 'Verified by user',
        badge: idx === 0 ? 'Lowest Entered' : undefined,
        url: buildStoreSearchUrl(o.retailer, mName.trim()),
        providerId: 'user-manual',
        verificationStatus: 'manual' as const,
        isVerified: true,
        isDemoData: false,
      })),
    };

    setManualProducts((prev) => [entry, ...prev]);
    setMName('');
    setMPriceA('');
    setMPriceB('');
    setMPriceC('');
    setManualOpen(false);
    notify('Added verified manual comparison!');
  };

  const handleAddBest = async (p: ComparedProduct) => {
    await addShoppingItem({
      name: p.name,
      category: p.category,
      brandModel: `${p.brand} · ${p.model}`,
      quantity: 1,
      unit: 'unit',
      estimatedUnitPrice: p.bestPrice,
      preferredRetailer: p.bestRetailer,
      priority: 'Planned',
      needOrWant: p.category === 'Groceries' ? 'Need' : 'Want',
      productUrl: p.offers[0]?.url,
      isRecurring: p.category === 'Groceries',
      purchased: false,
      addedBy: household.familyMembers[0] || 'Family',
      notes: p.isDemoData
        ? 'Demo price estimate — confirm live store price before checkout'
        : 'Based on user-verified manual comparison',
    });
  };

  const allProducts = [...manualProducts, ...(response?.products ?? [])];

  return (
    <div className="space-y-6">
      {/* Honest Data Banner + Exact 6-Status Marketplace Strip */}
      <div
        className={`flex flex-col gap-3 rounded-2xl border p-4 text-xs sm:flex-row sm:items-center sm:justify-between ${
          response?.mode === 'live' && !response.errorCode
            ? 'border-orange-200 bg-orange-50/90 text-orange-950'
            : response?.errorCode && response.errorCode !== 'NO_RESULTS'
              ? 'border-rose-200 bg-rose-50/90 text-rose-900'
              : 'border-amber-200 bg-amber-50/90 text-amber-900'
        }`}
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[#1F1A17] ring-1 ring-orange-200/70">
              {mktResult ? mktResult.overallStatus : 'Sample Data Mode'}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                mktResult?.amazonStatus === 'connected'
                  ? 'bg-[#FF7A00] text-white'
                  : mktResult?.amazonStatus === 'auth_error'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-200 text-slate-700'
              }`}
            >
              {mktResult?.amazonStatus === 'connected'
                ? 'Amazon Connected'
                : mktResult?.amazonStatus === 'auth_error'
                  ? 'Amazon: API Authentication Error'
                  : 'Amazon: Keys Missing'}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                mktResult?.flipkartStatus === 'connected'
                  ? 'bg-[#FF7A00] text-white'
                  : mktResult?.flipkartStatus === 'auth_error'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-200 text-slate-700'
              }`}
            >
              {mktResult?.flipkartStatus === 'connected'
                ? 'Flipkart Connected'
                : mktResult?.flipkartStatus === 'auth_error'
                  ? 'Flipkart: API Authentication Error'
                  : 'Flipkart: Keys Missing'}
            </span>
          </div>
          <p className="opacity-90">
            {mktResult?.note ||
              'Search any product (e.g. Nike shoes, Samsung Galaxy, LG television, Acer Nitro V) for real marketplace comparison.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setManualOpen(true)}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1F1A17] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#E85D04]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Manual Verified Price
        </button>
      </div>

      {/* Search & Filter */}
      <div className="ss-card p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-[#1F1A17]">Platforms supported:</span>
            {SUPPORTED_RETAILERS.slice(0, 6).map((store) => (
              <span key={store} className="rounded-md bg-orange-100/60 px-2 py-0.5 font-medium text-slate-700">
                {store}
              </span>
            ))}
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/75 bg-orange-50/55 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
            <Cpu className="h-3 w-3 text-[#E85D04]" />
            {response?.mode === 'live' ? 'Live Verified Provider' : response?.mode === 'unconfigured' ? 'Unconfigured Live API' : 'Local Demo Adapter'}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Acer Nitro, iPhone 17, Samsung TV, LG fridge, Nike shoes, rice…"
              className="w-full rounded-xl border border-orange-200/75 bg-orange-50/55 py-2.5 pl-10 pr-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              void runSearch(query, e.target.value);
            }}
            className="rounded-xl border border-orange-200/75 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700"
          >
            <option value="All">All Categories</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] transition hover:brightness-105 disabled:opacity-60"
          >
            Compare
          </button>
        </form>
      </div>

      {/* Product Comparison Cards */}
      {loading ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="ss-card space-y-2.5 p-5">
              <div className="h-4 w-24 animate-pulse rounded bg-slate-200/70" />
              <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200/70" />
              <div className="h-6 w-1/3 animate-pulse rounded bg-slate-200/70" />
            </div>
          ))}
        </div>
      ) : allProducts.length === 0 ? (
        <div className="ss-card p-10 text-center">
          <p className="font-display text-base font-bold text-[#1C130C]">
            {response?.errorCode === 'FUNCTION_NOT_DEPLOYED'
              ? 'Edge Function "price-compare" is not deployed yet'
              : response?.errorCode === 'MISSING_SERPAPI_KEY'
                ? 'SERPAPI_API_KEY is not configured in Supabase Secrets'
                : response?.errorCode === 'INVALID_SERPAPI_KEY'
                  ? 'SerpApi rejected the configured API key'
                  : response?.errorCode === 'QUOTA_EXCEEDED'
                    ? 'SerpApi search quota reached'
                    : response?.errorMessage
                      ? 'Live search error'
                      : 'No matching products found'}
          </p>
          <p className="mt-1.5 text-sm text-slate-600">
            {response?.errorMessage ||
              response?.note ||
              `Click "Add Manual Verified Price" to compare live prices you check for “${query}”.`}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {allProducts.map((product) => {
            const meta = getCategoryMeta(product.category);
            return (
              <TiltCard3D key={product.id} intensity={4} glowColor="rgba(255,176,0,0.18)" className="rounded-2xl">
              <div className="ss-card overflow-hidden">
                <div className="flex items-start justify-between gap-4 border-b border-orange-100 p-5">
                  <div className="flex min-w-0 items-start gap-3">
                    {(product.image_url ?? product.imageUrl) && (
                      <img
                        src={(product.image_url ?? product.imageUrl) || ''}
                        alt={product.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-20 w-20 shrink-0 rounded-xl border border-orange-200/75 bg-white object-contain p-1"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.bg} ${meta.text}`}>
                          {product.category}
                        </span>
                        {product.isDemoData ? (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            SAMPLE DATA
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-900">
                            <ShieldCheck className="h-3 w-3" />{' '}
                            {product.verificationStatus === 'manual' ? 'User-Verified' : 'Live Verified'}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-display text-base font-bold text-[#1F1A17]">
                        {product.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {product.brand} · {product.model}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[10px] font-semibold uppercase text-slate-400">
                      {product.isDemoData ? 'Lowest Demo' : 'Lowest Verified'}
                    </p>
                    <p className="font-display text-xl font-bold text-[#C2410C] tabular-nums">
                      {formatMoney(product.bestPrice, currency)}
                    </p>
                    {product.potentialSavings > 0 && (
                      <p className="text-[11px] font-semibold text-[#E85D04]">
                        Spread: {formatMoney(product.potentialSavings, currency)} ({product.savingsPercent}%)
                      </p>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-orange-100 px-5 py-1">
                  {product.offers.map((offer, idx) => (
                    <div key={`${offer.retailer}-${idx}`} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={idx === 0 ? 'font-bold text-[#1F1A17]' : 'text-slate-700'}>
                            {offer.retailer}
                          </span>
                          {offer.badge && (
                            <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#C2410C]">
                              {offer.badge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {offer.deliveryInfo}
                          {offer.warranty ? ` · ${offer.warranty}` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className={`font-bold tabular-nums ${idx === 0 ? 'text-[#C2410C]' : 'text-slate-800'}`}>
                          {formatMoney(offer.price, currency)}
                        </span>
                        {offer.url && (
                          <a
                            href={offer.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Open ${offer.retailer}`}
                            className="rounded-lg border border-orange-200/75 p-1.5 text-slate-500 hover:border-[#FFB000] hover:text-[#E85D04]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-orange-100 bg-orange-50/55 p-4">
                  <button
                    type="button"
                    onClick={() => void handleAddBest(product)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-3 py-2 text-xs font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] hover:brightness-105"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add to List
                  </button>
                  <button
                    type="button"
                    onClick={() => setScoreProduct(product)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1F1A17] px-3 py-2 text-xs font-semibold text-white hover:bg-[#3B1C08]"
                  >
                    <Gauge className="h-3.5 w-3.5 text-[#FFB000]" />
                    Score Buy
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void addPriceAlert({
                        productName: product.name,
                        targetPrice: Math.round(product.bestPrice * 0.92),
                        currentBestPrice: product.bestPrice,
                        retailer: product.bestRetailer,
                      })
                    }
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-orange-200/75 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-orange-50/55"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    Watch
                  </button>
                </div>
              </div>
              </TiltCard3D>
            );
          })}
        </div>
      )}

      {/* Price Alerts */}
      <section className="ss-card p-5">
        <h3 className="mb-3 font-display text-base font-bold text-[#1F1A17]">
          Active Price Watch Targets ({priceAlerts.length})
        </h3>
        {priceAlerts.length === 0 ? (
          <p className="text-xs text-slate-500">Click Watch on any product above to track your target price.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {priceAlerts.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 rounded-xl bg-orange-50/55 p-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1F1A17]">{a.productName}</p>
                  <p className="text-xs text-slate-500">
                    Target <strong className="text-[#C2410C]">{formatMoney(a.targetPrice, currency)}</strong> · Ref {formatMoney(a.currentBestPrice, currency)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void deletePriceAlert(a.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Manual Verified Comparison Modal */}
      <Modal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Add Manual Verified Price Comparison"
        subtitle="Enter real prices you checked directly on authorized retailer sites"
      >
        <form onSubmit={handleAddManual} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Product Name / Model</label>
            <input
              type="text"
              required
              value={mName}
              onChange={(e) => setMName(e.target.value)}
              placeholder="e.g., Acer Nitro V 15 RTX 4050"
              className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm"
            />
          </div>
          {[
            { s: mStoreA, setS: setMStoreA, p: mPriceA, setP: setMPriceA, lbl: 'Store 1 (Required)' },
            { s: mStoreB, setS: setMStoreB, p: mPriceB, setP: setMPriceB, lbl: 'Store 2' },
            { s: mStoreC, setS: setMStoreC, p: mPriceC, setP: setMPriceC, lbl: 'Store 3' },
          ].map((row) => (
            <div key={row.lbl} className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">{row.lbl}</label>
                <input
                  type="text"
                  value={row.s}
                  onChange={(e) => row.setS(e.target.value)}
                  className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Price ({currency})</label>
                <input
                  type="number"
                  min="1"
                  required={row.lbl.includes('Required')}
                  value={row.p}
                  onChange={(e) => row.setP(e.target.value)}
                  className="w-full rounded-xl border border-orange-200/75 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
          ))}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setManualOpen(false)} className="rounded-xl border border-orange-200/75 px-4 py-2 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] hover:brightness-105">
              Save Verified Comparison
            </button>
          </div>
        </form>
      </Modal>

      {scoreProduct && (
        <DecisionScoreModal
          open={Boolean(scoreProduct)}
          onClose={() => setScoreProduct(null)}
          initialName={scoreProduct.name}
          initialPrice={scoreProduct.bestPrice}
          initialSavingsPct={scoreProduct.savingsPercent}
          initialVerified={!scoreProduct.isDemoData}
        />
      )}
    </div>
  );
}
