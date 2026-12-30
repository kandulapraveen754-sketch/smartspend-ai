import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  Clock,
  Cpu,
  Database,
  Filter,
  History,
  Info,
  Search,
  Trash2,
} from 'lucide-react';
import { UniversalProductCard } from '../components/ui/UniversalProductCard';
import { useAppData } from '../context/AppDataContext';
import {
  getCatalogFacets,
  getCatalogSuggestions,
  invokeUniversalSearch,
  parseNaturalQuery,
} from '../lib/api';
import { PRODUCT_CATEGORIES, SUPPORTED_RETAILERS, buildStoreSearchUrl, formatMoney } from '../lib/format';
import type {
  CatalogFacets,
  CatalogSuggestion,
  PriceCompareResponse,
  UniversalProduct,
} from '../types';

export function UniversalSearchPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    household,
    currency,
    savedProducts,
    recentlyViewed,
    searchHistory,
    addShoppingItem,
    toggleSaveProduct,
    recordRecentlyViewed,
    recordSearchHistory,
    clearSearchHistory,
  } = useAppData();

  const initialQ = params.get('q') ?? '';
  const initialCat = params.get('category') ?? 'All';

  const [query, setQuery] = useState(initialQ);
  const [category, setCategory] = useState(initialCat);
  const [brand, setBrand] = useState('All');
  const [merchant, setMerchant] = useState('All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'relevance' | 'price_asc' | 'price_desc' | 'newest'>('relevance');
  const [pageSize, setPageSize] = useState(50);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<UniversalProduct[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<{ price: number; id: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<PriceCompareResponse | null>(null);
  const [facets, setFacets] = useState<CatalogFacets | null>(null);
  const [suggestions, setSuggestions] = useState<CatalogSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [demoFallback, setDemoFallback] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    void getCatalogFacets().then(setFacets);
  }, []);

  // Debounced autocomplete suggestions from indexed catalog
  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void getCatalogSuggestions(query.trim(), 8).then(setSuggestions);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query]);

  const runSearch = useCallback(
    async (opts?: {
      q?: string;
      cat?: string;
      b?: string;
      m?: string;
      minP?: string;
      maxP?: string;
      src?: string;
      pg?: number;
      size?: number;
      s?: 'relevance' | 'price_asc' | 'price_desc' | 'newest';
      cursor?: { price: number; id: string } | null;
      append?: boolean;
      forceDemo?: boolean;
    }) => {
      const rawQ = opts?.q ?? query;
      const parsed = parseNaturalQuery(rawQ);
      const qVal = parsed.query === rawQ.trim() ? rawQ : parsed.query;
      const cVal = opts?.cat ?? category;
      const bVal = opts?.b ?? brand;
      const mVal = opts?.m ?? merchant;
      const minPVal = opts?.minP ?? minPrice;
      const maxPVal = opts?.maxP ?? maxPrice;
      const srcVal = opts?.src ?? sourceFilter;
      const pg = opts?.pg ?? 1;
      const sz = opts?.size ?? pageSize;
      const sVal = opts?.s ?? sortBy;
      const isAppend = Boolean(opts?.append);
      const modePreference = (opts?.forceDemo ?? demoFallback) ? 'demo' : 'auto';

      if (isAppend) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await invokeUniversalSearch({
          query: qVal,
          category: cVal,
          brand: bVal,
          merchant: mVal,
          minPrice: minPVal ? Number(minPVal) : parsed.minPrice,
          maxPrice: maxPVal ? Number(maxPVal) : parsed.maxPrice,
          sourceTypes:
            srcVal === 'all'
              ? undefined
              : [srcVal as 'live' | 'synced' | 'historical' | 'demo'],
          sortBy: sVal,
          page: pg,
          pageSize: sz,
          cursor: opts?.cursor ?? null,
          modePreference,
        });

        setResponse(res);
        setPage(pg);
        setHasMore(Boolean(res.hasMore));
        setNextCursor(res.nextCursor ?? null);
        setItems((prev) => (isAppend ? [...prev, ...res.products] : res.products));

        if (rawQ.trim() && !isAppend) {
          recordSearchHistory({
            query: rawQ.trim(),
            category: cVal !== 'All' ? cVal : undefined,
            resultCount: res.totalResults,
            mode: res.mode,
          });
        }
      } catch {
        setError('Unable to reach product search provider. Please retry.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [query, category, brand, merchant, minPrice, maxPrice, sourceFilter, pageSize, sortBy, demoFallback, recordSearchHistory]
  );

  useEffect(() => {
    if (initialQ.trim()) {
      void runSearch({ q: initialQ, cat: initialCat, pg: 1 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQ, initialCat]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    setDemoFallback(false);
    setParams(query.trim() ? { q: query.trim() } : {});
    void runSearch({ q: query, pg: 1, cursor: null, forceDemo: false });
  };

  const handleLoadMore = () => {
    void runSearch({ pg: page + 1, cursor: nextCursor, append: true });
  };

  const handleAddToList = async (p: UniversalProduct) => {
    await addShoppingItem({
      name: p.title,
      category: p.category,
      brand: p.brand,
      model: p.model,
      brandModel: [p.brand, p.model].filter(Boolean).join(' · ') || undefined,
      quantity: 1,
      unit: 'unit',
      estimatedUnitPrice: p.bestPrice || p.price || 0,
      preferredRetailer: p.bestRetailer || p.store || 'Compare Stores',
      priority: 'Planned',
      needOrWant: 'Want',
      productUrl: p.productUrl,
      dataProvider: p.dataProvider,
      verificationStatus: p.verificationStatus,
      isRecurring: false,
      purchased: false,
      addedBy: household.familyMembers[0] || 'Family',
    });
  };

  const categoryOptions =
    facets && facets.categories.length > 0
      ? facets.categories.map((c) => ({ label: `${c.name} (${c.count.toLocaleString('en-IN')})`, value: c.slug || c.name }))
      : PRODUCT_CATEGORIES.map((c) => ({ label: c, value: c }));

  const brandOptions =
    facets && facets.brands.length > 0
      ? facets.brands.map((b) => ({ label: `${b.name} (${b.count.toLocaleString('en-IN')})`, value: b.name }))
      : (response?.availableBrands ?? []).map((b) => ({ label: b, value: b }));

  const merchantOptions =
    facets && facets.merchants.length > 0
      ? facets.merchants.map((m) => ({ label: `${m.name} (${m.count.toLocaleString('en-IN')})`, value: m.name }))
      : SUPPORTED_RETAILERS.map((r) => ({ label: r, value: r }));

  return (
    <div className="space-y-5">
      {/* Top Search & Indexed Count Bar */}
      <div className="ss-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/75 bg-orange-50/55 px-3 py-1 font-semibold text-slate-700">
            <Database className="h-3.5 w-3.5 text-[#E85D04]" />
            {facets && facets.totalProducts > 0 ? (
              <span>
                <strong>{facets.totalProducts.toLocaleString('en-IN')}</strong> indexed products ·{' '}
                <strong>{facets.totalOffers.toLocaleString('en-IN')}</strong> offers
              </span>
            ) : (
              <span>Indexed catalog: 0 imported rows · Supplemental live search enabled</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200/75 bg-white px-3 py-1.5 font-semibold text-slate-700 lg:hidden"
          >
            <Filter className="h-3.5 w-3.5" /> Filters
          </button>
        </div>

        <form onSubmit={handleSubmit} className="relative flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => window.setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowSuggestions(true);
              }}
              placeholder='Search any product, brand, model, or "laptops under 60000"...'
              className="w-full rounded-xl border border-orange-200/75 bg-orange-50/55 py-3 pl-11 pr-4 text-sm text-[#1F1A17] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border border-orange-200/75 bg-white shadow-xl">
                {suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onMouseDown={() => {
                      setQuery(s.title);
                      setShowSuggestions(false);
                      void runSearch({ q: s.title, pg: 1, cursor: null });
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs hover:bg-orange-50"
                  >
                    <span className="truncate font-medium text-[#1F1A17]">{s.title}</span>
                    <span className="shrink-0 font-bold text-[#C2410C] tabular-nums">
                      {s.lowest_price ? formatMoney(Number(s.lowest_price), currency) : s.category}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-6 py-3 text-sm font-bold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] transition hover:brightness-105 disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            {loading ? 'Searching…' : 'Search'}
          </button>
        </form>

        {/* Search History */}
        {searchHistory.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-orange-100 pt-3 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-400">
              <History className="h-3.5 w-3.5" /> Recent:
            </span>
            {searchHistory.slice(0, 6).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  setQuery(h.query);
                  setParams({ q: h.query });
                  void runSearch({ q: h.query, pg: 1, cursor: null });
                }}
                className="rounded-full bg-orange-100/60 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-orange-50 hover:text-[#E85D04]"
              >
                {h.query}
              </button>
            ))}
            <button
              type="button"
              onClick={clearSearchHistory}
              className="ml-auto inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-600"
            >
              <Trash2 className="h-3 w-3" /> Clear
            </button>
          </div>
        )}
      </div>

      {/* Main Two-Column E-Commerce Layout: Sidebar Filters + Results Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Sidebar Filters */}
        <aside className={`ss-card h-fit space-y-4 p-4 lg:col-span-3 lg:block ${mobileFiltersOpen ? 'block' : 'hidden'}`}>
          <div className="flex items-center justify-between">
            <h3 className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#1F1A17]">
              <Filter className="h-4 w-4 text-[#E85D04]" /> Filters
            </h3>
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setBrand('All');
                setMerchant('All');
                setMinPrice('');
                setMaxPrice('');
                setSourceFilter('all');
                setSortBy('relevance');
                void runSearch({ cat: 'All', b: 'All', m: 'All', minP: '', maxP: '', src: 'all', s: 'relevance', pg: 1, cursor: null });
              }}
              className="text-[11px] font-semibold text-[#C2410C] hover:underline"
            >
              Reset
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  void runSearch({ cat: e.target.value, pg: 1, cursor: null });
                }}
                className="w-full rounded-lg border border-orange-200/75 bg-white px-2.5 py-2"
              >
                <option value="All">All Categories</option>
                {categoryOptions.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Brand</label>
              <select
                value={brand}
                onChange={(e) => {
                  setBrand(e.target.value);
                  void runSearch({ b: e.target.value, pg: 1, cursor: null });
                }}
                className="w-full rounded-lg border border-orange-200/75 bg-white px-2.5 py-2"
              >
                <option value="All">All Brands</option>
                {brandOptions.map((b) => (
                  <option key={b.value} value={b.value}>{b.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Marketplace</label>
              <select
                value={merchant}
                onChange={(e) => {
                  setMerchant(e.target.value);
                  void runSearch({ m: e.target.value, pg: 1, cursor: null });
                }}
                className="w-full rounded-lg border border-orange-200/75 bg-white px-2.5 py-2"
              >
                <option value="All">All Marketplaces</option>
                {merchantOptions.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Price Range ({currency})</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="rounded-lg border border-orange-200/75 px-2.5 py-2 tabular-nums"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="rounded-lg border border-orange-200/75 px-2.5 py-2 tabular-nums"
                />
              </div>
              <button
                type="button"
                onClick={() => void runSearch({ pg: 1, cursor: null })}
                className="mt-2 w-full rounded-lg bg-[#1F1A17] py-1.5 text-[11px] font-semibold text-white hover:bg-[#E85D04]"
              >
                Apply Price Filter
              </button>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Data Source</label>
              <select
                value={sourceFilter}
                onChange={(e) => {
                  setSourceFilter(e.target.value);
                  void runSearch({ src: e.target.value, pg: 1, cursor: null });
                }}
                className="w-full rounded-lg border border-orange-200/75 bg-white px-2.5 py-2"
              >
                <option value="all">All Sources</option>
                <option value="live">Live Provider Only</option>
                <option value="synced">Synchronized Catalog</option>
                <option value="historical">Historical Dataset</option>
                <option value="demo">Demo Records</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Per Page</label>
              <select
                value={pageSize}
                onChange={(e) => {
                  const sz = Number(e.target.value);
                  setPageSize(sz);
                  void runSearch({ size: sz, pg: 1, cursor: null });
                }}
                className="w-full rounded-lg border border-orange-200/75 bg-white px-2.5 py-2"
              >
                <option value={25}>25 per page</option>
                <option value={50}>50 per page (default)</option>
                <option value={100}>100 per page</option>
              </select>
            </div>
          </div>
        </aside>

        {/* Results Column */}
        <div className="space-y-4 lg:col-span-9">
          {/* Status + Sort Bar */}
          {response && (
            <div
              className={`flex flex-col gap-2 rounded-2xl border p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between ${
                response.mode === 'live'
                  ? 'border-orange-200 bg-orange-50 text-orange-950'
                  : response.mode === 'unconfigured'
                    ? 'border-slate-300 bg-orange-100/60 text-slate-800'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              <div className="flex items-start gap-2">
                {response.mode === 'live' ? (
                  <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-[#E85D04]" />
                ) : (
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <div>
                  <span className="font-bold uppercase tracking-wider">
                    {response.mode === 'live'
                      ? response.provider
                      : response.mode === 'unconfigured'
                        ? 'CATALOG / LIVE SOURCE NOTICE'
                        : 'DEMO DATA (ILLUSTRATIVE SAMPLES ONLY)'}
                  </span>
                  <p className="mt-0.5">{response.note}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="font-bold tabular-nums">
                  {items.length} / {response.totalResults.toLocaleString('en-IN')} shown
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => {
                    const v = e.target.value as 'relevance' | 'price_asc' | 'price_desc' | 'newest';
                    setSortBy(v);
                    void runSearch({ s: v, pg: 1, cursor: null });
                  }}
                  className="rounded-lg border border-orange-200/75 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700"
                >
                  <option value="relevance">Relevance</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="newest">Newest</option>
                </select>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="ss-card space-y-2.5 p-5">
                  <div className="h-4 w-24 animate-pulse rounded bg-slate-200/70" />
                  <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200/70" />
                  <div className="h-6 w-1/3 animate-pulse rounded bg-slate-200/70" />
                </div>
              ))}
            </div>
          ) : items.length > 0 ? (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                {items.map((p) => (
                  <UniversalProductCard
                    key={p.id}
                    product={p}
                    currency={currency}
                    isSaved={savedProducts.some((s) => s.product.id === p.id)}
                    onOpenDetails={recordRecentlyViewed}
                    onAddToList={(item) => void handleAddToList(item)}
                    onToggleSave={toggleSaveProduct}
                    onAskAi={(item) =>
                      navigate(`/assistant?q=${encodeURIComponent(`Should I buy ${item.title} (${item.bestPrice > 0 ? `₹${item.bestPrice}` : 'check price'}) right now?`)}`)
                    }
                  />
                ))}
              </div>

              {hasMore && (
                <div className="flex justify-center pt-3">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={handleLoadMore}
                    className="rounded-xl bg-[#1F1A17] px-8 py-3 text-sm font-bold text-white transition hover:bg-[#E85D04] disabled:opacity-60"
                  >
                    {loadingMore ? 'Loading more…' : `Load More (next ${pageSize})`}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="ss-card p-8 text-center">
              <span className="inline-flex rounded-full bg-slate-200 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                {response?.errorCode ?? (response?.mode === 'unconfigured' ? 'EMPTY_CATALOG' : 'NO_RESULTS')}
              </span>
              <h3 className="mt-3 font-display text-lg font-bold text-[#1F1A17]">
                {response?.errorCode === 'FUNCTION_NOT_DEPLOYED'
                  ? 'Edge Function "price-compare" is not deployed yet'
                  : response?.errorCode === 'AUTH_REQUIRED'
                    ? 'Redeploy price-compare with --no-verify-jwt for public access'
                    : response?.errorCode === 'MISSING_SERPAPI_KEY'
                      ? 'SERPAPI_API_KEY secret is missing in Supabase'
                      : `No matching products found for "${query}"`}
              </h3>
              <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
                {response?.errorMessage ||
                  response?.note ||
                  'SmartSpend AI never fabricates marketplace listings or catalog counts.'}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void runSearch({ q: query, pg: 1, cursor: null })}
                  className="rounded-xl bg-[#1F1A17] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E85D04]"
                >
                  Retry Search
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoFallback(true);
                    setQuery('');
                    void runSearch({ q: '', pg: 1, cursor: null, forceDemo: true });
                  }}
                  className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  Browse Demo Samples (20 items)
                </button>
              </div>

              {query.trim() && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2 border-t border-orange-100 pt-4">
                  {['Amazon India', 'Flipkart', 'Myntra', 'Croma', 'Reliance Digital'].map((store) => (
                    <a
                      key={store}
                      href={buildStoreSearchUrl(store, query.trim())}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-orange-200/75 bg-orange-50/55 px-3.5 py-2 text-xs font-semibold text-[#1F1A17] hover:border-[#FF7A00] hover:bg-orange-50"
                    >
                      Search {store} ↗
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {(savedProducts.length > 0 || recentlyViewed.length > 0) && (
            <div className="grid gap-5 pt-2 lg:grid-cols-2">
              {savedProducts.length > 0 && (
                <section className="ss-card p-5">
                  <h3 className="mb-3 inline-flex items-center gap-2 font-display text-sm font-bold text-[#1F1A17]">
                    <Bookmark className="h-4 w-4 text-[#E85D04]" /> Saved Products ({savedProducts.length})
                  </h3>
                  <div className="space-y-2.5">
                    {savedProducts.slice(0, 4).map((r) => (
                      <UniversalProductCard key={r.id} product={r.product} currency={currency} compact onOpenDetails={recordRecentlyViewed} />
                    ))}
                  </div>
                </section>
              )}
              {recentlyViewed.length > 0 && (
                <section className="ss-card p-5">
                  <h3 className="mb-3 inline-flex items-center gap-2 font-display text-sm font-bold text-[#1F1A17]">
                    <Clock className="h-4 w-4 text-slate-500" /> Recently Viewed ({recentlyViewed.length})
                  </h3>
                  <div className="space-y-2.5">
                    {recentlyViewed.slice(0, 4).map((p) => (
                      <UniversalProductCard key={p.id} product={p} currency={currency} compact onOpenDetails={recordRecentlyViewed} />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
