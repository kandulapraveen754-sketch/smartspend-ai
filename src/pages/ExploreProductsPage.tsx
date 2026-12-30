import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowUpDown,
  ExternalLink,
  Eye,
  Globe,
  Heart,
  Plus,
  Scale,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { DecisionScoreModal } from '../components/ui/DecisionScoreModal';
import { TiltCard3D } from '../components/ui/Motion3D';
import { useAppData } from '../context/AppDataContext';
import { invokeUniversalSearch } from '../lib/api';
import { PRODUCT_CATEGORIES, formatMoney } from '../lib/format';
import { SAMPLE_CATEGORY_COUNTS, SAMPLE_EXPLORE_CATALOG } from '../lib/sampleCatalog';
import type { PriceCompareResponse, UniversalProduct } from '../types';

type PriceRangeKey = 'all' | 'under_1k' | '1k_10k' | '10k_50k' | 'over_50k';
type SortKey = 'featured' | 'price_asc' | 'price_desc' | 'rating_desc' | 'name_asc';

const LIVE_CHIPS = ['Acer Nitro V', 'Samsung Galaxy', 'Vivo V70', 'iPhone 15', 'Nike shoes', 'LG television'];

function CatalogCardImage({ src, alt, isSample }: { src?: string | null; alt: string; isSample?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  return (
    <div className="relative h-52 w-full overflow-hidden bg-white">
      {src && !errored ? (
        <>
          {!loaded && (
            <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200/70" />
          )}
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={() => setErrored(true)}
            className={`h-full w-full object-cover object-center transition-all duration-300 group-hover:scale-105 ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-orange-100/60 px-4 text-center text-xs font-medium text-slate-400">
          {alt}
        </div>
      )}
      <span
        className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-xs ${
          isSample ? 'bg-amber-100/95 text-amber-900' : 'bg-[#FF7A00] text-white'
        }`}
      >
        {isSample ? 'Sample Data' : 'Live Price'}
      </span>
    </div>
  );
}

export function ExploreProductsPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { household, currency, addShoppingItem, savedProducts, toggleSaveProduct, recordRecentlyViewed } =
    useAppData();

  const [mode, setMode] = useState<'sample' | 'live'>(params.get('mode') === 'live' ? 'live' : 'sample');
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [selectedCat, setSelectedCat] = useState<string>(params.get('category') ?? 'All');
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [priceRange, setPriceRange] = useState<PriceRangeKey>('all');
  const [sortBy, setSortBy] = useState<SortKey>('featured');

  const [liveLoading, setLiveLoading] = useState(false);
  const [liveResponse, setLiveResponse] = useState<PriceCompareResponse | null>(null);
  const [scoreTarget, setScoreTarget] = useState<UniversalProduct | null>(null);

  const runLiveSearch = useCallback(async (q: string, cat: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setLiveResponse(null);
      return;
    }
    setMode('live');
    setLiveLoading(true);
    try {
      const res = await invokeUniversalSearch({
        query: trimmed,
        category: cat,
        pageSize: 50,
        modePreference: 'auto',
      });
      setLiveResponse(res);
    } finally {
      setLiveLoading(false);
    }
  }, []);

  useEffect(() => {
    const q0 = params.get('q') ?? '';
    if (params.get('mode') === 'live' && q0.trim()) {
      void runLiveSearch(q0, params.get('category') ?? 'All');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sampleBrands = useMemo(() => {
    const pool =
      selectedCat === 'All'
        ? SAMPLE_EXPLORE_CATALOG
        : SAMPLE_EXPLORE_CATALOG.filter((p) => p.category === selectedCat);
    return Array.from(new Set(pool.map((p) => p.brand).filter((b): b is string => Boolean(b)))).sort();
  }, [selectedCat]);

  const filteredSample = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = SAMPLE_EXPLORE_CATALOG.filter((p) => {
      if (selectedCat !== 'All' && p.category !== selectedCat) return false;
      if (selectedBrand !== 'All' && p.brand !== selectedBrand) return false;
      if (priceRange === 'under_1k' && p.bestPrice >= 1000) return false;
      if (priceRange === '1k_10k' && (p.bestPrice < 1000 || p.bestPrice >= 10000)) return false;
      if (priceRange === '10k_50k' && (p.bestPrice < 10000 || p.bestPrice >= 50000)) return false;
      if (priceRange === 'over_50k' && p.bestPrice < 50000) return false;
      if (q) {
        const hay = `${p.title} ${p.brand ?? ''} ${p.model ?? ''} ${p.category} ${p.description ?? ''}`.toLowerCase();
        const tokens = q.split(/\s+/).filter(Boolean);
        if (!tokens.every((t) => hay.includes(t))) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.bestPrice - b.bestPrice);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.bestPrice - a.bestPrice);
    if (sortBy === 'rating_desc') return [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    if (sortBy === 'name_asc') return [...list].sort((a, b) => a.title.localeCompare(b.title));
    return list;
  }, [query, selectedCat, selectedBrand, priceRange, sortBy]);

  const displayProducts = mode === 'live' ? liveResponse?.products ?? [] : filteredSample;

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
      preferredRetailer: p.isDemoData ? 'Compare Stores' : p.bestRetailer || 'Compare Stores',
      priority: 'Planned',
      needOrWant: p.category === 'Groceries' || p.category === 'Medicines' ? 'Need' : 'Want',
      productUrl: p.productUrl,
      dataProvider: p.dataProvider,
      verificationStatus: p.verificationStatus,
      isRecurring: p.category === 'Groceries',
      purchased: false,
      addedBy: household.familyMembers[0] || 'Family',
      notes: p.isDemoData
        ? 'Added from sample catalogue — verify live price before buying'
        : undefined,
    });
  };

  return (
    <div className="space-y-5">
      {/* Honest Mode Switch Banner */}
      <div
        className={`flex flex-col gap-3 rounded-2xl border px-4 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between ${
          mode === 'live'
            ? liveResponse?.errorCode && liveResponse.errorCode !== 'NO_RESULTS'
              ? 'border-rose-200 bg-rose-50 text-rose-900'
              : 'border-orange-200 bg-orange-50 text-orange-950'
            : 'border-amber-200 bg-amber-50/90 text-amber-900'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            {mode === 'sample' ? (
              <>
                <strong>SAMPLE CATALOGUE · Illustrative Prices Only:</strong>{' '}
                <strong>{SAMPLE_EXPLORE_CATALOG.length}</strong> products across all{' '}
                <strong>{PRODUCT_CATEGORIES.length}</strong> categories with verified product photos.
                Sample prices, discounts, and ratings are illustrative and <strong>separate</strong>{' '}
                from live marketplace prices.
              </>
            ) : (
              <>
                <strong>
                  {liveResponse?.errorCode
                    ? `${liveResponse.errorCode}:`
                    : liveResponse?.provider || 'LIVE MARKETPLACE SEARCH:'}
                </strong>{' '}
                {liveResponse?.errorMessage ||
                  liveResponse?.note ||
                  'Separate live API search — never mixed with sample catalogue prices.'}
              </>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1 rounded-xl bg-white/80 p-1 ring-1 ring-orange-200/70">
          <button
            type="button"
            onClick={() => setMode('sample')}
            className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
              mode === 'sample' ? 'bg-amber-500 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sample ({SAMPLE_EXPLORE_CATALOG.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('live');
              if (query.trim()) void runLiveSearch(query, selectedCat);
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
              mode === 'live' ? 'bg-[#FF7A00] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Globe className="h-3 w-3" /> Live API
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="ss-card p-4 sm:p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setParams(query.trim() ? { q: query.trim(), mode } : {});
            if (mode === 'live') void runLiveSearch(query, selectedCat);
          }}
          className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
        >
          <div className="relative box-border w-full min-w-0 sm:max-w-[480px] sm:flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                mode === 'sample'
                  ? 'Search 120 sample products by name, brand, or category…'
                  : 'Search live stores (Acer Nitro V, Samsung Galaxy, Vivo V70)…'
              }
              className="box-border w-full rounded-xl border border-[#FF7A00]/25 bg-orange-50/55 py-2.5 pl-10 pr-4 text-sm text-[#1C130C] placeholder:text-slate-400 transition-all duration-200 focus:border-[#FF7A00] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/20"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {mode === 'sample' && query.trim() && (
              <button
                type="button"
                onClick={() => void runLiveSearch(query, selectedCat)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-4 py-2.5 text-xs font-bold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] transition hover:brightness-105"
              >
                <Globe className="h-3.5 w-3.5" /> Search Live Prices
              </button>
            )}
            {mode === 'live' && (
              <button
                type="submit"
                disabled={liveLoading}
                className="btn-electric inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold disabled:opacity-60"
              >
                <Search className="h-3.5 w-3.5" />
                {liveLoading ? 'Searching…' : 'Search Live'}
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate(`/compare?q=${encodeURIComponent(query)}`)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-orange-200/75 bg-white px-4 py-2.5 text-xs font-semibold text-[#1C130C] transition hover:bg-orange-50/55"
            >
              <Scale className="h-4 w-4 text-[#FF7A00]" /> Compare
            </button>
          </div>
        </form>

        {mode === 'live' && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-400">Live queries:</span>
            {LIVE_CHIPS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setQuery(term);
                  void runLiveSearch(term, 'All');
                }}
                className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 font-medium text-orange-900 hover:bg-orange-100"
              >
                {term}
              </button>
            ))}
          </div>
        )}

        {mode === 'sample' && (
          <div className="mt-3.5 flex flex-wrap items-center gap-2.5 border-t border-orange-100 pt-3.5 text-xs">
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="rounded-xl border border-orange-200/75 bg-white px-3 py-2 font-semibold text-slate-700"
            >
              <option value="All">All Brands ({sampleBrands.length})</option>
              {sampleBrands.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>

            <select
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value as PriceRangeKey)}
              className="rounded-xl border border-orange-200/75 bg-white px-3 py-2 font-semibold text-slate-700"
            >
              <option value="all">Any Price</option>
              <option value="under_1k">Under ₹1,000</option>
              <option value="1k_10k">₹1,000 – ₹10,000</option>
              <option value="10k_50k">₹10,000 – ₹50,000</option>
              <option value="over_50k">Above ₹50,000</option>
            </select>

            <div className="ml-auto flex items-center gap-2">
              <span className="font-semibold text-slate-500 tabular-nums">
                {filteredSample.length} product{filteredSample.length === 1 ? '' : 's'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-xl border border-orange-200/75 bg-white px-2.5 py-1.5">
                <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="bg-transparent font-semibold text-slate-700 focus:outline-none"
                >
                  <option value="featured">Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating_desc">Highest Rated</option>
                  <option value="name_asc">Name: A to Z</option>
                </select>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* All 20 Functional Category Buttons */}
      <div className="ss-card p-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedCat('All');
              setSelectedBrand('All');
              if (mode === 'live' && query.trim()) void runLiveSearch(query, 'All');
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              selectedCat === 'All'
                ? 'bg-gradient-to-r from-[#FF7A00] to-[#E85D04] text-white shadow-sm'
                : 'bg-orange-100/60 text-slate-700 hover:bg-orange-200/70'
            }`}
          >
            All Categories ({SAMPLE_EXPLORE_CATALOG.length})
          </button>
          {PRODUCT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCat(cat);
                setSelectedBrand('All');
                if (mode === 'live' && query.trim()) void runLiveSearch(query, cat);
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                selectedCat === cat ? 'bg-gradient-to-r from-[#FF7A00] to-[#E85D04] text-white shadow-[0_6px_16px_-6px_rgba(255,122,0,0.6)]'
                  : 'bg-orange-100/60 text-slate-700 hover:bg-orange-200/70'
              }`}
            >
              {cat} ({SAMPLE_CATEGORY_COUNTS[cat] ?? 0})
            </button>
          ))}
        </div>
      </div>

      {/* Responsive Product Grid */}
      {liveLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="ss-card overflow-hidden">
              <div className="h-52 animate-pulse bg-slate-200/70" />
              <div className="space-y-2.5 p-4">
                <div className="h-4 w-24 animate-pulse rounded bg-slate-200/70" />
                <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200/70" />
                <div className="h-6 w-1/3 animate-pulse rounded bg-slate-200/70" />
              </div>
            </div>
          ))}
        </div>
      ) : displayProducts.length === 0 ? (
        <div className="ss-card p-10 text-center">
          <p className="font-display text-base font-bold text-[#1C130C]">
            {mode === 'live'
              ? query.trim()
                ? liveResponse?.errorMessage || `No live products matched “${query}”`
                : 'Enter a product query above to run a live search'
              : `No sample products matched “${query}”`}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {mode === 'sample'
              ? 'Try resetting your brand/price filter or click Search Live Prices.'
              : 'Or switch back to the 120-item Sample Catalogue tab.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {displayProducts.map((p, idx) => {
            const isSaved = savedProducts.some((s) => s.product.id === p.id);
            const img = p.image_url ?? p.imageUrl;
            const discount =
              p.discountPercent && p.discountPercent > 0
                ? p.discountPercent
                : p.originalPrice && p.originalPrice > p.bestPrice
                  ? Math.round(((p.originalPrice - p.bestPrice) / p.originalPrice) * 100)
                  : 0;

            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(idx * 0.02, 0.2) }}
              >
                <TiltCard3D intensity={4} glowColor="rgba(255,122,0,0.2)" className="h-full rounded-2xl">
                  <article className="ss-card group flex h-full flex-col overflow-hidden transition-shadow duration-300 hover:shadow-xl">
                    {/* Large Real Product Image */}
                    <div className="relative">
                      <Link
                        to={`/product/${encodeURIComponent(p.id)}`}
                        state={{ product: p }}
                        onClick={() => recordRecentlyViewed(p)}
                        className="block"
                      >
                        <CatalogCardImage src={img} alt={p.title} isSample={p.isDemoData} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleSaveProduct(p)}
                        aria-label={isSaved ? 'Remove from wishlist' : 'Add to wishlist'}
                        className="absolute right-2.5 top-2.5 rounded-full bg-white/95 p-2 text-slate-500 shadow-sm transition hover:scale-105 hover:text-rose-500"
                      >
                        <Heart className={`h-4 w-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
                      </button>
                    </div>

                    {/* Product Info */}
                    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold uppercase tracking-wide text-[#FF7A00]">
                            {p.brand || 'Brand'}
                          </span>
                          <span className="rounded-full bg-orange-100/60 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            {p.category}
                          </span>
                        </div>

                        <Link
                          to={`/product/${encodeURIComponent(p.id)}`}
                          state={{ product: p }}
                          onClick={() => recordRecentlyViewed(p)}
                          className="mt-1.5 block line-clamp-2 font-display text-sm font-bold leading-snug text-[#1F1A17] hover:text-[#E85D04]"
                        >
                          {p.title}
                        </Link>

                        {/* Rating & Availability */}
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                          {typeof p.rating === 'number' && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#FF7A00] px-1.5 py-0.5 font-bold text-white">
                              {p.rating.toFixed(1)}
                              <Star className="h-2.5 w-2.5 fill-white text-white" />
                            </span>
                          )}
                          {p.reviewCount && (
                            <span className="text-slate-500">
                              ({p.reviewCount.toLocaleString('en-IN')})
                            </span>
                          )}
                          <span
                            className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              p.availability === 'Limited Stock'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-orange-50 text-[#C2410C]'
                            }`}
                          >
                            {p.availability || 'In Stock'}
                          </span>
                        </div>

                        {/* Sample / Live Price + Original Strikethrough + Discount */}
                        <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
                          <span className="font-display text-lg font-extrabold text-[#1F1A17] tabular-nums">
                            {formatMoney(p.bestPrice, currency)}
                          </span>
                          {p.originalPrice && p.originalPrice > p.bestPrice && (
                            <span className="text-xs text-slate-400 line-through tabular-nums">
                              {formatMoney(p.originalPrice, currency)}
                            </span>
                          )}
                          {discount > 0 && (
                            <span className="text-xs font-bold text-[#C2410C]">
                              {discount}% off
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {p.isDemoData ? 'Illustrative sample price' : p.bestRetailer}
                        </p>
                      </div>

                      {/* Actions: Add to List, Compare, View Details, Ask AI */}
                      <div className="grid grid-cols-2 gap-1.5 border-t border-orange-100 pt-3">
                        <button
                          type="button"
                          onClick={() => void handleAddToList(p)}
                          className="inline-flex items-center justify-center gap-1 rounded-lg bg-gradient-to-r from-[#FF7A00] to-[#E85D04] px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,122,0,0.55)] transition hover:brightness-105"
                        >
                          <Plus className="h-3 w-3" /> Add to List
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            recordRecentlyViewed(p);
                            navigate(`/compare?q=${encodeURIComponent(p.brand ? `${p.brand} ${p.title.split(' ').slice(1, 3).join(' ')}` : p.title)}`);
                          }}
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-orange-200/75 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-orange-50/55"
                        >
                          <Scale className="h-3 w-3" /> Compare
                        </button>
                        <Link
                          to={`/product/${encodeURIComponent(p.id)}`}
                          state={{ product: p }}
                          onClick={() => recordRecentlyViewed(p)}
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-orange-200/75 bg-orange-50/55 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-orange-100/60"
                        >
                          <Eye className="h-3 w-3" /> View Details
                        </Link>
                        {!p.isDemoData && p.productUrl ? (
                          <a
                            href={p.productUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1F1A17] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#3B1C08]"
                          >
                            Buy <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/assistant?q=${encodeURIComponent(
                                  `Should I buy ${p.title} (${formatMoney(p.bestPrice, currency)} sample price)?`
                                )}`
                              )
                            }
                            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1F1A17] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#3B1C08]"
                          >
                            <Sparkles className="h-3 w-3 text-[#FFB000]" /> Ask AI
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                </TiltCard3D>
              </motion.div>
            );
          })}
        </div>
      )}

      {scoreTarget && (
        <DecisionScoreModal
          open={Boolean(scoreTarget)}
          onClose={() => setScoreTarget(null)}
          initialName={scoreTarget.title}
          initialPrice={scoreTarget.bestPrice}
          initialSavingsPct={scoreTarget.savingsPercent}
          initialVerified={!scoreTarget.isDemoData}
        />
      )}
    </div>
  );
}
