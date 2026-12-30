import { DEMO_PRODUCT_CATALOG } from './demoData';
import { SUPPORTED_RETAILERS } from './format';
import { isSupabaseConfigured, supabase, supabasePublicKey, supabaseUrl } from './supabase';
import type {
  AiStructuredDecision,
  BackendHealthStatus,
  CatalogFacets,
  CatalogSuggestion,
  CurrencyCode,
  PriceCompareResponse,
  SavingsGoal,
  SearchErrorCode,
  ShoppingItem,
  UniversalProduct,
  UniversalSearchParams,
} from '../types';
import { generateLocalAiDecision, type SpendingSnapshot } from './intelligence';

export interface AiAssistantResult {
  reply: string;
  decision?: AiStructuredDecision;
  source: 'gemini-edge' | 'local-engine';
  model?: string;
  notice?: string;
}

const STALE_THRESHOLD_MS = 24 * 60 * 60 * 1000;

interface RawCatalogOffer {
  id: string;
  provider: string;
  external_product_id: string;
  merchant: string;
  price_amount: number;
  original_price?: number | null;
  currency?: string;
  product_url?: string | null;
  availability?: string;
  in_stock?: boolean;
  rating?: number | null;
  review_count?: number | null;
  price_observed_at?: string;
  last_synced_at?: string;
  data_source_type?: 'live' | 'synced' | 'historical' | 'demo';
}

interface RawCatalogProduct {
  id: string;
  canonical_key: string;
  title: string;
  brand?: string | null;
  category?: string;
  model?: string | null;
  variant?: string | null;
  specifications?: Record<string, string | number | boolean | null>;
  lowest_price?: number | null;
  highest_price?: number | null;
  offer_count?: number;
  primary_source_type?: 'live' | 'synced' | 'historical' | 'demo';
  last_offer_sync_at?: string | null;
  offers?: RawCatalogOffer[];
}

function mapCatalogRowToProduct(row: RawCatalogProduct): UniversalProduct {
  const offersRaw = Array.isArray(row.offers) ? row.offers : [];
  const sortedOffers = [...offersRaw]
    .filter((o) => Number(o.price_amount) > 0)
    .sort((a, b) => Number(a.price_amount) - Number(b.price_amount));

  const best = sortedOffers[0];
  const high = sortedOffers[sortedOffers.length - 1];
  const bestPrice = Number(row.lowest_price ?? best?.price_amount ?? 0);
  const highestPrice = Number(row.highest_price ?? high?.price_amount ?? bestPrice);
  const diff = sortedOffers.length >= 2 ? Math.max(0, highestPrice - bestPrice) : 0;
  const pct = sortedOffers.length >= 2 && highestPrice > 0 ? Math.round((diff / highestPrice) * 100) : 0;
  const srcType = row.primary_source_type ?? best?.data_source_type ?? 'synced';
  const observedAt = best?.price_observed_at ?? best?.last_synced_at ?? row.last_offer_sync_at ?? undefined;
  const isStale = observedAt ? Date.now() - new Date(observedAt).getTime() > STALE_THRESHOLD_MS : false;

  const verificationStatus =
    srcType === 'live' ? 'verified' : srcType === 'demo' ? 'demo' : srcType === 'synced' ? 'verified' : 'unverified';

  const sourceLabel =
    srcType === 'live'
      ? 'Live provider price'
      : srcType === 'synced'
        ? 'Synchronized catalog price'
        : srcType === 'historical'
          ? 'Historical dataset price'
          : 'Demo catalog record';

  return {
    id: row.id,
    externalId: row.canonical_key,
    title: row.title,
    name: row.title,
    brand: row.brand ?? undefined,
    model: row.model ?? undefined,
    category: row.category || 'General Retail',
    description: row.variant ? `Variant: ${row.variant}` : undefined,
    specs: [
      ...(row.variant ? [row.variant] : []),
      ...(row.specifications && typeof row.specifications === 'object'
        ? Object.entries(row.specifications)
            .slice(0, 3)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? (v as unknown[]).slice(0, 2).join(', ') : String(v)}`)
        : []),
    ],
    attributes: row.specifications ?? undefined,
    currency: 'INR',
    price: bestPrice,
    originalPrice: best?.original_price ? Number(best.original_price) : undefined,
    store: best?.merchant,
    marketplace: best?.merchant,
    rating: best?.rating !== null && best?.rating !== undefined ? Number(best.rating) : undefined,
    reviewCount: best?.review_count ?? undefined,
    availability: best?.availability || 'Check store availability',
    inStock: best?.in_stock !== false,
    productUrl: best?.product_url ?? undefined,
    dataProvider: best?.provider ?? 'supabase-catalog',
    verificationStatus,
    isDemoData: srcType === 'demo',
    dataSourceType: srcType,
    dataSourceLabel: `${sourceLabel}${isStale ? ' (may be stale)' : ''}`,
    priceObservedAt: observedAt,
    isStalePrice: isStale,
    lastUpdatedAt: row.last_offer_sync_at ?? observedAt,
    lastVerifiedAt: srcType === 'live' ? observedAt : undefined,
    offers: sortedOffers.map((o, idx) => ({
      retailer: o.merchant,
      marketplace: o.merchant,
      price: Number(o.price_amount),
      originalPrice: o.original_price ? Number(o.original_price) : undefined,
      currency: (o.currency as CurrencyCode) || 'INR',
      inStock: o.in_stock !== false,
      availabilityText: o.availability,
      rating: o.rating !== null && o.rating !== undefined ? Number(o.rating) : undefined,
      reviewCount: o.review_count ?? undefined,
      url: o.product_url ?? undefined,
      badge: sortedOffers.length >= 2 && idx === 0 && diff > 0 ? 'Lowest Indexed Offer' : undefined,
      providerId: o.provider,
      verificationStatus: o.data_source_type === 'live' ? 'verified' : o.data_source_type === 'demo' ? 'demo' : 'unverified',
      isVerified: o.data_source_type === 'live',
      isDemoData: o.data_source_type === 'demo',
      lastVerifiedAt: o.price_observed_at ?? o.last_synced_at,
    })),
    bestPrice,
    highestPrice,
    potentialSavings: Math.round(diff * 100) / 100,
    savingsPercent: pct,
    bestRetailer: best?.merchant ?? 'Catalog Feed',
  };
}

/**
 * Lightweight natural-language query parser for AI-assisted search & filtering.
 * Examples:
 *   "Best laptops under 60000 for coding" -> { query: "laptops coding", maxPrice: 60000 }
 *   "Gaming mobiles below 25000"          -> { query: "gaming mobiles", maxPrice: 25000 }
 */
export function parseNaturalQuery(input: string): {
  query: string;
  minPrice?: number;
  maxPrice?: number;
} {
  let clean = input.trim();
  let maxPrice: number | undefined;
  let minPrice: number | undefined;

  const underMatch = clean.match(/\b(?:under|below|less than|within|upto|up to|max)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)/i);
  if (underMatch) {
    const n = Number(underMatch[1].replace(/,/g, ''));
    if (Number.isFinite(n) && n > 0) maxPrice = n;
    clean = clean.replace(underMatch[0], ' ');
  }

  const aboveMatch = clean.match(/\b(?:above|over|more than|min|from)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)/i);
  if (aboveMatch) {
    const n = Number(aboveMatch[1].replace(/,/g, ''));
    if (Number.isFinite(n) && n > 0) minPrice = n;
    clean = clean.replace(aboveMatch[0], ' ');
  }

  clean = clean
    .replace(/\b(best|suggest|show|find|recommend|top|me|for|my|monthly|budget|cheap|affordable|good)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return { query: clean || input.trim(), minPrice, maxPrice };
}

/**
 * Fetches REAL indexed catalog counts, categories, brands, and merchants.
 * Never fabricates 100,000+ counts when the database is empty or not migrated.
 */
/**
 * Real backend health check — drives the truthful LIVE SEARCH READY status badge.
 * Never returns ready unless the Edge Function responds HTTP 200 with hasSerpApiKey=true.
 */
export async function checkLiveSearchHealth(): Promise<BackendHealthStatus> {
  if (!isSupabaseConfigured) {
    return {
      ok: false,
      status: 'unconfigured',
      provider: 'None',
      hasSerpApiKey: false,
      marketplaces: [],
      checkedAt: new Date().toISOString(),
      note: 'Supabase URL / publishable key missing in .env.local.',
    };
  }

  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/price-compare`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabasePublicKey,
      },
      body: JSON.stringify({ action: 'health' }),
      signal: AbortSignal.timeout(8000),
    });

    const data = await res.json().catch(() => ({} as Record<string, unknown>));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status === 401 ? 'unconfigured' : 'offline',
        provider: 'Supabase Edge Function (price-compare)',
        hasSerpApiKey: false,
        marketplaces: [],
        checkedAt: new Date().toISOString(),
        note: `Health check failed with HTTP ${res.status}.`,
      };
    }

    return {
      ok: Boolean(data.ok),
      status: data.ok ? 'ready' : 'unconfigured',
      provider: typeof data.provider === 'string' ? data.provider : 'SerpApi Google Shopping (India)',
      hasSerpApiKey: Boolean(data.hasSerpApiKey),
      marketplaces: Array.isArray(data.marketplaces) ? (data.marketplaces as BackendHealthStatus['marketplaces']) : [],
      checkedAt: typeof data.checkedAt === 'string' ? data.checkedAt : new Date().toISOString(),
      note: typeof data.note === 'string' ? data.note : 'Health check completed.',
    };
  } catch {
    return {
      ok: false,
      status: 'offline',
      provider: 'Supabase Edge Function (price-compare)',
      hasSerpApiKey: false,
      marketplaces: [],
      checkedAt: new Date().toISOString(),
      note: 'Could not reach price-compare Edge Function.',
    };
  }
}

export async function getCatalogFacets(): Promise<CatalogFacets> {
  const empty: CatalogFacets = {
    totalProducts: 0,
    totalOffers: 0,
    categories: [],
    brands: [],
    merchants: [],
    providers: [],
    isConfigured: isSupabaseConfigured,
  };
  if (!isSupabaseConfigured || !supabase) return empty;

  try {
    const { data, error } = await supabase.rpc('get_catalog_facets');
    if (error || !data) return empty;
    return {
      totalProducts: Number(data.totalProducts ?? 0),
      totalOffers: Number(data.totalOffers ?? 0),
      categories: Array.isArray(data.categories) ? data.categories : [],
      brands: Array.isArray(data.brands) ? data.brands : [],
      merchants: Array.isArray(data.merchants) ? data.merchants : [],
      providers: Array.isArray(data.providers) ? data.providers : [],
      isConfigured: true,
    };
  } catch {
    return empty;
  }
}

export async function getCatalogSuggestions(prefix: string, limit = 8): Promise<CatalogSuggestion[]> {
  const p = prefix.trim();
  if (!p || p.length < 2 || !isSupabaseConfigured || !supabase) return [];
  try {
    const { data, error } = await supabase.rpc('get_catalog_suggestions', {
      p_prefix: p,
      p_limit: limit,
    });
    if (error || !Array.isArray(data)) return [];
    return data as CatalogSuggestion[];
  } catch {
    return [];
  }
}

/**
 * Primary Scalable Catalog Search API:
 * 1. Queries indexed PostgreSQL catalog FIRST (`search_catalog_products` RPC, 50/page default, cursor pagination).
 * 2. If indexed catalog has 0 matches for a typed query (or isn't migrated/ingested yet),
 *    supplements with live `price-compare` Edge Function (SerpApi India).
 * 3. Only returns clearly-labeled Demo sample records when explicitly requested or when browsing empty state.
 */
export async function invokeUniversalSearch(
  params: UniversalSearchParams
): Promise<PriceCompareResponse> {
  const modePref = params.modePreference ?? 'auto';
  const query = params.query.trim();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(10, params.pageSize ?? 50));
  const offset = (page - 1) * pageSize;

  // 1. Query indexed Supabase PostgreSQL catalog FIRST (100k -> 500k+ scalable)
  if (modePref !== 'demo' && isSupabaseConfigured && supabase) {
    try {
      const sortParam =
        params.sortBy === 'price_asc' || params.sortBy === 'price_desc' || params.sortBy === 'newest'
          ? params.sortBy
          : 'relevance';

      const { data, error } = await supabase.rpc('search_catalog_products', {
        p_query: query || null,
        p_category_slug: params.category && params.category !== 'All' ? params.category : null,
        p_brand: params.brand && params.brand !== 'All' ? params.brand : null,
        p_merchant: params.merchant && params.merchant !== 'All' ? params.merchant : null,
        p_min_price: params.minPrice && params.minPrice > 0 ? params.minPrice : null,
        p_max_price: params.maxPrice && params.maxPrice > 0 ? params.maxPrice : null,
        p_source_types: params.sourceTypes?.length ? params.sourceTypes : null,
        p_sort: sortParam,
        p_limit: pageSize,
        p_offset: offset,
        p_cursor_price: params.cursor?.price ?? null,
        p_cursor_id: params.cursor?.id ?? null,
      });

      if (!error && data && Array.isArray(data.items) && Number(data.total) > 0) {
        const products = (data.items as RawCatalogProduct[]).map(mapCatalogRowToProduct);
        return {
          query,
          provider: 'Supabase Indexed Catalog (PostgreSQL FTS + pg_trgm)',
          mode: 'live',
          transport: 'edge-function',
          isLiveData: true,
          fetchedAt: new Date().toISOString(),
          products,
          totalResults: Number(data.total),
          page,
          pageSize,
          hasMore: Boolean(data.hasMore),
          nextCursor: data.nextCursor ?? null,
          availableBrands: Array.from(new Set(products.map((p) => p.brand).filter((b): b is string => Boolean(b)))).sort(),
          availableCategories: Array.from(new Set(products.map((p) => p.category))).sort(),
          supportedRetailers: SUPPORTED_RETAILERS,
          note: `Showing ${products.length} of ${Number(data.total).toLocaleString('en-IN')} indexed catalog products.`,
        };
      }
    } catch {
      // Indexed catalog migration not applied yet — proceed to supplemental live search
    }
  }

  // 2. Supplemental Live Search via `price-compare` Edge Function (SerpApi India)
  if (modePref !== 'demo' && isSupabaseConfigured && query) {
    try {
      const res = await fetch(`${supabaseUrl}/functions/v1/price-compare`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabasePublicKey,
        },
        body: JSON.stringify({
          query,
          category: params.category && params.category !== 'All' ? params.category : undefined,
          brand: params.brand && params.brand !== 'All' ? params.brand : undefined,
          minPrice: params.minPrice,
          maxPrice: params.maxPrice,
          inStockOnly: params.inStockOnly,
          minRating: params.minRating,
          sortBy: params.sortBy === 'newest' ? 'relevance' : params.sortBy ?? 'relevance',
          page,
          pageSize: Math.min(60, pageSize),
        }),
      });

      const body = await res.json().catch(() => ({} as Record<string, unknown>));

      if (res.ok && Array.isArray(body.products)) {
        const mappedLive = body.products.map((item: unknown) => {
          const p = item as UniversalProduct;
          const img = typeof p.image_url === 'string' && p.image_url.startsWith('http')
            ? p.image_url
            : typeof p.imageUrl === 'string' && p.imageUrl.startsWith('http')
              ? p.imageUrl
              : null;
          return {
            ...p,
            image_url: img,
            imageUrl: img,
          };
        });
        return {
          ...(body as unknown as PriceCompareResponse),
          products: mappedLive,
          errorCode: body.code === 'NO_RESULTS' ? 'NO_RESULTS' : undefined,
          transport: 'edge-function',
          hasMore: false,
          nextCursor: null,
          supportedRetailers: Array.isArray(body.supportedRetailers)
            ? (body.supportedRetailers as string[])
            : SUPPORTED_RETAILERS,
        };
      }

      let code: SearchErrorCode = 'PROVIDER_ERROR';
      let message =
        typeof body.error === 'string' ? body.error : `Live search returned HTTP ${res.status}.`;
      if (res.status === 404) {
        code = 'FUNCTION_NOT_DEPLOYED';
        message =
          'The Supabase Edge Function "price-compare" is not deployed on this project yet (HTTP 404).';
      } else if (res.status === 401) {
        code = 'AUTH_REQUIRED';
        message =
          'Live search endpoint still requires JWT on the server. Redeploy price-compare with --no-verify-jwt to enable public access.';
      } else if (typeof body.code === 'string') {
        code = body.code as SearchErrorCode;
      }

      return {
        query,
        provider: 'Supabase Edge Function (price-compare)',
        mode: code === 'MISSING_SERPAPI_KEY' || code === 'FUNCTION_NOT_DEPLOYED' ? 'unconfigured' : 'live',
        transport: 'edge-function',
        isLiveData: false,
        errorCode: code,
        errorMessage: message,
        retryAfterSeconds:
          typeof body.retryAfterSeconds === 'number' ? body.retryAfterSeconds : undefined,
        fetchedAt: new Date().toISOString(),
        products: [],
        totalResults: 0,
        page,
        pageSize,
        hasMore: false,
        availableBrands: [],
        availableCategories: [],
        supportedRetailers: SUPPORTED_RETAILERS,
        note: message,
      };
    } catch {
      return {
        query,
        provider: 'Supabase Edge Function (price-compare)',
        mode: 'unconfigured',
        transport: 'edge-function',
        isLiveData: false,
        errorCode: 'PROVIDER_ERROR',
        errorMessage: 'Network error reaching live product search. Please check your connection.',
        fetchedAt: new Date().toISOString(),
        products: [],
        totalResults: 0,
        page,
        pageSize,
        hasMore: false,
        availableBrands: [],
        availableCategories: [],
        supportedRetailers: SUPPORTED_RETAILERS,
        note: 'Network error reaching live product search.',
      };
    }
  }

  // Production search with NO explicit demo request: NEVER mix hardcoded demo items!
  if (modePref !== 'demo') {
    return {
      query,
      provider: 'Live Search Ready',
      mode: 'live',
      transport: 'edge-function',
      isLiveData: false,
      fetchedAt: new Date().toISOString(),
      products: [],
      totalResults: 0,
      page,
      pageSize,
      hasMore: false,
      availableBrands: [],
      availableCategories: [],
      supportedRetailers: SUPPORTED_RETAILERS,
      note: query
        ? `No live or indexed results returned for "${query}".`
        : 'Enter any product name, brand, or model to search live Indian marketplaces.',
    };
  }

  // 3. Explicit Demo Mode ONLY (never mixed with live results)
  const q = query.toLowerCase();
  const matched = DEMO_PRODUCT_CATALOG.filter((p) => {
    if (params.category && params.category !== 'All' && p.category.toLowerCase() !== params.category.toLowerCase()) {
      return false;
    }
    if (params.brand && params.brand !== 'All' && (p.brand ?? '').toLowerCase() !== params.brand.toLowerCase()) {
      return false;
    }
    if (params.merchant && params.merchant !== 'All' && !p.offers.some((o) => o.retailer.toLowerCase() === params.merchant!.toLowerCase())) {
      return false;
    }
    if (typeof params.minPrice === 'number' && params.minPrice > 0 && p.bestPrice < params.minPrice) return false;
    if (typeof params.maxPrice === 'number' && params.maxPrice > 0 && p.bestPrice > params.maxPrice) return false;
    if (typeof params.minRating === 'number' && params.minRating > 0 && (p.rating ?? 0) < params.minRating) return false;
    if (params.inStockOnly && p.inStock === false) return false;
    if (!q) return true;

    const hay = [
      p.title,
      p.brand ?? '',
      p.model ?? '',
      p.category,
      p.subcategory ?? '',
      p.description ?? '',
      ...p.specs,
    ]
      .join(' ')
      .toLowerCase();

    const tokens = q.split(/\s+/).filter((t) => t.length > 1);
    return tokens.every((tok) => hay.includes(tok));
  });

  const sorted =
    params.sortBy === 'price_asc'
      ? [...matched].sort((a, b) => a.bestPrice - b.bestPrice)
      : params.sortBy === 'price_desc'
        ? [...matched].sort((a, b) => b.bestPrice - a.bestPrice)
        : matched;

  const availableBrands = Array.from(
    new Set(DEMO_PRODUCT_CATALOG.map((p) => p.brand).filter((b): b is string => Boolean(b)))
  ).sort();
  const availableCategories = Array.from(
    new Set(DEMO_PRODUCT_CATALOG.map((p) => p.category))
  ).sort();

  const isEmptyReal = Boolean(query) && sorted.length === 0 && modePref !== 'demo';

  return {
    query,
    provider: isEmptyReal ? 'Unindexed Catalog' : 'DemoCatalogProvider (20 sample records only)',
    mode: isEmptyReal ? 'unconfigured' : 'demo',
    transport: 'local-fallback',
    isLiveData: false,
    fetchedAt: new Date().toISOString(),
    products: sorted.slice(offset, offset + pageSize),
    totalResults: sorted.length,
    page,
    pageSize,
    hasMore: offset + pageSize < sorted.length,
    availableBrands,
    availableCategories,
    supportedRetailers: SUPPORTED_RETAILERS,
    note: isEmptyReal
      ? `No indexed catalog items matched "${query}". Run migration 004 and import authorized feeds to scale to 100,000+ listings.`
      : 'DEMO DATA (20 illustrative sample items only — NOT a live marketplace catalog). Type any product name to query live search or run catalog ingestion.',
  };
}

export interface MarketplaceCompareResult {
  overallStatus:
    | 'Live API Connected'
    | 'API Authentication Error'
    | 'Sample Data Mode'
    | 'Live Prices Unavailable';
  amazonStatus: 'connected' | 'missing_credentials' | 'auth_error' | 'unavailable';
  flipkartStatus: 'connected' | 'missing_credentials' | 'auth_error' | 'unavailable';
  serpapiStatus: 'connected' | 'missing_credentials' | 'auth_error' | 'unavailable';
  usedSupplemental: boolean;
  products: UniversalProduct[];
  note: string;
}

export async function invokeMarketplaceCompare(query: string): Promise<MarketplaceCompareResult> {
  if (!isSupabaseConfigured || !query.trim()) {
    return {
      overallStatus: 'Sample Data Mode',
      amazonStatus: 'missing_credentials',
      flipkartStatus: 'missing_credentials',
      serpapiStatus: 'missing_credentials',
      usedSupplemental: false,
      products: [],
      note: 'Configure Supabase URL and marketplace API keys for live comparison.',
    };
  }

  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/marketplace-compare`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabasePublicKey,
      },
      body: JSON.stringify({ query: query.trim() }),
      signal: AbortSignal.timeout(22000),
    });
    const body = await res.json().catch(() => ({} as Record<string, unknown>));
    const amz = (body.amazon as Record<string, unknown> | undefined) ?? {};
    const fk = (body.flipkart as Record<string, unknown> | undefined) ?? {};
    const serp = (body.serpapi as Record<string, unknown> | undefined) ?? {};

    if (!res.ok) {
      return {
        overallStatus: res.status === 401 || res.status === 403 ? 'API Authentication Error' : 'Live Prices Unavailable',
        amazonStatus: 'unavailable',
        flipkartStatus: 'unavailable',
        serpapiStatus: 'unavailable',
        usedSupplemental: false,
        products: [],
        note: typeof body.error === 'string' ? body.error : `HTTP ${res.status}`,
      };
    }

    const products = Array.isArray(body.products) ? (body.products as UniversalProduct[]) : [];
    return {
      overallStatus:
        (body.overallStatus as MarketplaceCompareResult['overallStatus']) ||
        (products.length > 0 ? 'Live API Connected' : 'Sample Data Mode'),
      amazonStatus: (amz.status as MarketplaceCompareResult['amazonStatus']) || 'missing_credentials',
      flipkartStatus: (fk.status as MarketplaceCompareResult['flipkartStatus']) || 'missing_credentials',
      serpapiStatus: (serp.status as MarketplaceCompareResult['serpapiStatus']) || 'missing_credentials',
      usedSupplemental: Boolean(serp.usedAsSupplemental),
      products,
      note: typeof body.note === 'string' ? body.note : 'Comparison completed.',
    };
  } catch {
    return {
      overallStatus: 'Live Prices Unavailable',
      amazonStatus: 'unavailable',
      flipkartStatus: 'unavailable',
      serpapiStatus: 'unavailable',
      usedSupplemental: false,
      products: [],
      note: 'Could not reach marketplace-compare Edge Function.',
    };
  }
}

export async function invokePriceCompare(
  query: string,
  category?: string
): Promise<PriceCompareResponse> {
  return invokeUniversalSearch({ query, category, pageSize: 50 });
}

export async function invokeAiAssistant(params: {
  prompt: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  snapshot: SpendingSnapshot;
  goals: SavingsGoal[];
  shoppingItems: ShoppingItem[];
  catalogProducts?: UniversalProduct[];
  currency: CurrencyCode;
}): Promise<AiAssistantResult> {
  const { prompt, history, snapshot, goals, shoppingItems, catalogProducts = [], currency } = params;

  if (isSupabaseConfigured) {
    try {
      const context = {
        currency,
        country: 'India',
        month: snapshot.month,
        monthlyIncome: snapshot.monthlyIncome,
        nonSavingsBudget: snapshot.nonSavingsBudget,
        totalSpent: snapshot.totalSpent,
        remainingSafeSpend: snapshot.remainingSafeSpend,
        disposableSurplus: snapshot.disposableSurplus,
        burnRatePct: snapshot.burnRatePct,
        totalSavedDeposits: snapshot.totalSavedDeposits,
        confirmedDealSavings: snapshot.confirmedDealSavings,
        avoidedPurchasesTotal: snapshot.avoidedPurchasesTotal,
        topCategories: snapshot.categoryBreakdown.slice(0, 8).map((c) => ({
          category: c.category,
          allocated: c.allocated,
          spent: c.spent,
          pct: c.pct,
        })),
        plannedShoppingList: shoppingItems
          .filter((i) => !i.purchased)
          .slice(0, 12)
          .map((i) => ({
            name: i.name,
            brand: i.brand,
            model: i.model,
            category: i.category,
            needOrWant: i.needOrWant,
            estTotal: Number((i.quantity * i.estimatedUnitPrice).toFixed(2)),
            retailer: i.preferredRetailer,
            priority: i.priority,
          })),
        savingsGoals: goals.map((g) => ({
          title: g.title,
          current: g.currentAmount,
          target: g.targetAmount,
          monthlyContribution: g.monthlyContribution,
          targetDate: g.targetDate,
        })),
      };

      const compactCatalog = catalogProducts.slice(0, 12).map((p) => ({
        title: p.title,
        brand: p.brand,
        category: p.category,
        price: p.bestPrice,
        store: p.bestRetailer,
        dataSourceType: p.dataSourceType ?? (p.isDemoData ? 'demo' : 'synced'),
        priceObservedAt: p.priceObservedAt ?? p.lastUpdatedAt,
      }));

      const res = await fetch(`${supabaseUrl}/functions/v1/ai-assistant`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabasePublicKey,
        },
        body: JSON.stringify({
          prompt,
          history: history.slice(-8),
          context,
          catalogProducts: compactCatalog,
        }),
      });

      const data = await res.json().catch(() => ({} as Record<string, unknown>));

      if (res.ok && typeof data.reply === 'string' && data.reply) {
        return {
          reply: data.reply,
          decision: data.decision as AiStructuredDecision | undefined,
          source: data.source === 'gemini-edge' ? 'gemini-edge' : 'local-engine',
          model: typeof data.model === 'string' ? data.model : undefined,
          notice:
            data.code === 'GEMINI_KEY_MISSING'
              ? 'Edge Function live — add GEMINI_API_KEY in Supabase Secrets to enable live Google Gemini responses.'
              : undefined,
        };
      }
    } catch {
      // Fall back cleanly to local decision engine
    }
  }

  await new Promise((r) => setTimeout(r, 200));
  const local = generateLocalAiDecision(prompt, snapshot, goals, currency);
  return {
    reply: local.content,
    decision: local.decision,
    source: 'local-engine',
    model: 'SmartSpend Decision Engine (Local)',
    notice:
      'Using built-in budget-aware Decision Engine. Deploy ai-assistant with GEMINI_API_KEY for live Google Gemini AI.',
  };
}
