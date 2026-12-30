import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getMarketplaceIntegrationStatus } from '../_shared/marketplaces.ts';
import {
  checkRateLimit,
  getCachedProducts,
  getProviderRegistryStatus,
  ProviderError,
  setCachedProducts,
  SUPPORTED_RETAILERS,
  type UniversalProduct,
} from '../_shared/price-adapter.ts';

function getClientKey(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return `ip:${cfIp}`;
  const fwd = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (fwd) return `ip:${fwd}`;
  return 'ip:public';
}

function applyFiltersAndSort(
  items: UniversalProduct[],
  params: {
    brand?: string;
    minPrice?: number;
    maxPrice?: number;
    inStockOnly?: boolean;
    minRating?: number;
    sortBy?: string;
  }
): UniversalProduct[] {
  let out = items;
  if (params.brand && params.brand !== 'All') {
    const b = params.brand.toLowerCase();
    out = out.filter((p) => (p.brand ?? '').toLowerCase() === b);
  }
  if (typeof params.minPrice === 'number' && params.minPrice > 0) {
    out = out.filter((p) => p.bestPrice >= params.minPrice!);
  }
  if (typeof params.maxPrice === 'number' && params.maxPrice > 0) {
    out = out.filter((p) => p.bestPrice <= params.maxPrice!);
  }
  if (params.inStockOnly) {
    out = out.filter((p) => p.inStock !== false);
  }
  if (typeof params.minRating === 'number' && params.minRating > 0) {
    out = out.filter((p) => (p.rating ?? 0) >= params.minRating!);
  }
  if (params.sortBy === 'price_asc') {
    out = [...out].sort((a, b) => a.bestPrice - b.bestPrice);
  } else if (params.sortBy === 'price_desc') {
    out = [...out].sort((a, b) => b.bestPrice - a.bestPrice);
  }
  return out;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' }, 405);
  }

  try {
    const body = await req.json().catch(() => ({}));

    // Real backend health check endpoint (drives truthful LIVE SEARCH READY indicator)
    if (body.action === 'health') {
      const { status } = getProviderRegistryStatus();
      const marketplaces = getMarketplaceIntegrationStatus();
      const hasSerpApiKey = Boolean(Deno.env.get('SERPAPI_API_KEY')?.trim());
      return jsonResponse({
        ok: hasSerpApiKey,
        status: hasSerpApiKey ? 'ready' : 'unconfigured',
        provider: status.activeProvider,
        mode: status.mode,
        hasSerpApiKey,
        marketplaces,
        checkedAt: new Date().toISOString(),
        note: hasSerpApiKey
          ? 'Live shopping provider configured and reachable.'
          : 'SERPAPI_API_KEY is missing in Supabase Edge Function Secrets.',
      });
    }

    const query = typeof body.query === 'string' ? body.query.trim().slice(0, 160) : '';
    const category =
      typeof body.category === 'string' ? body.category.trim().slice(0, 80) : undefined;
    const brand = typeof body.brand === 'string' ? body.brand.trim().slice(0, 80) : undefined;
    const minPrice = typeof body.minPrice === 'number' ? body.minPrice : undefined;
    const maxPrice = typeof body.maxPrice === 'number' ? body.maxPrice : undefined;
    const minRating = typeof body.minRating === 'number' ? body.minRating : undefined;
    const inStockOnly = Boolean(body.inStockOnly);
    const sortBy = typeof body.sortBy === 'string' ? body.sortBy : 'relevance';
    const page = Math.max(1, Number(body.page) || 1);
    const pageSize = Math.min(60, Math.max(10, Number(body.pageSize) || 50));

    const { provider, status } = getProviderRegistryStatus();
    if (!provider) {
      return jsonResponse(
        {
          error: 'SERPAPI_API_KEY is not configured in Supabase Edge Function Secrets.',
          code: 'MISSING_SERPAPI_KEY',
          query,
          provider: status.activeProvider,
          mode: 'unconfigured',
          isLiveData: false,
          fetchedAt: new Date().toISOString(),
          products: [],
          totalResults: 0,
          page,
          pageSize,
          availableBrands: [],
          availableCategories: [],
          supportedRetailers: SUPPORTED_RETAILERS,
          providerStatus: status,
          note: status.setupSummary,
        },
        503
      );
    }

    if (!query) {
      return jsonResponse({
        query: '',
        provider: provider.displayName,
        mode: 'live',
        isLiveData: true,
        fetchedAt: new Date().toISOString(),
        products: [],
        totalResults: 0,
        page,
        pageSize,
        availableBrands: [],
        availableCategories: [],
        supportedRetailers: SUPPORTED_RETAILERS,
        providerStatus: status,
        note: 'Enter any product, brand, or model name to run a live search.',
      });
    }

    // Check 10-minute isolate cache first to conserve SerpApi quota
    const cached = getCachedProducts(query, category, page);
    let rawProducts: UniversalProduct[];
    let cacheHit = false;

    if (cached) {
      rawProducts = cached;
      cacheHit = true;
    } else {
      const rate = checkRateLimit(getClientKey(req));
      if (!rate.allowed) {
        return jsonResponse(
          {
            error: `Search rate limit reached. Please wait ${rate.retryAfterSeconds}s before trying a new live query.`,
            code: 'RATE_LIMITED',
            retryAfterSeconds: rate.retryAfterSeconds,
            mode: 'live',
            isLiveData: false,
            products: [],
          },
          429
        );
      }

      rawProducts = await provider.searchProducts({ query, category, page, pageSize });
      if (rawProducts.length > 0) {
        setCachedProducts(query, category, page, rawProducts);
      }
    }

    const availableBrands = Array.from(
      new Set(rawProducts.map((p) => p.brand).filter((b): b is string => Boolean(b)))
    ).sort();
    const availableCategories = Array.from(
      new Set(rawProducts.map((p) => p.category).filter(Boolean))
    ).sort();

    const filtered = applyFiltersAndSort(rawProducts, {
      brand,
      minPrice,
      maxPrice,
      inStockOnly,
      minRating,
      sortBy,
    });

    if (filtered.length === 0) {
      return jsonResponse({
        query,
        provider: provider.displayName,
        mode: 'live',
        code: 'NO_RESULTS',
        isLiveData: true,
        cacheHit,
        fetchedAt: new Date().toISOString(),
        products: [],
        totalResults: 0,
        page,
        pageSize,
        availableBrands,
        availableCategories,
        supportedRetailers: SUPPORTED_RETAILERS,
        providerStatus: status,
        note: `No live product listings matched "${query}" on Google Shopping India.`,
      });
    }

    return jsonResponse({
      query,
      provider: provider.displayName,
      mode: 'live',
      isLiveData: true,
      cacheHit,
      fetchedAt: new Date().toISOString(),
      products: filtered,
      totalResults: filtered.length,
      page,
      pageSize,
      availableBrands,
      availableCategories,
      supportedRetailers: SUPPORTED_RETAILERS,
      providerStatus: status,
      note: cacheHit
        ? `Cached live results from ${provider.displayName}. Verify final checkout price on each marketplace.`
        : `Live results from ${provider.displayName}. Verify final checkout price on each marketplace.`,
    });
  } catch (err) {
    if (err instanceof ProviderError) {
      return jsonResponse(
        {
          error: err.message,
          code: err.code,
          mode: err.code === 'MISSING_SERPAPI_KEY' ? 'unconfigured' : 'live',
          isLiveData: false,
          products: [],
          totalResults: 0,
        },
        err.httpStatus
      );
    }

    console.error('price-compare unexpected error:', err);
    return jsonResponse(
      {
        error: 'Unexpected error while retrieving live product results.',
        code: 'PROVIDER_ERROR',
        isLiveData: false,
        products: [],
        totalResults: 0,
      },
      502
    );
  }
});
