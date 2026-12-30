import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import {
  hasAmazonCredentials,
  searchAmazonIndia,
  type MarketplaceApiStatus,
} from '../_shared/amazon-client.ts';
import { hasFlipkartCredentials, searchFlipkart } from '../_shared/flipkart-client.ts';
import {
  checkRateLimit,
  getCachedProducts,
  getProviderRegistryStatus,
  setCachedProducts,
  type UniversalProduct,
} from '../_shared/price-adapter.ts';

function mergeEquivalentProducts(items: UniversalProduct[]): UniversalProduct[] {
  const map = new Map<string, UniversalProduct>();
  for (const item of items) {
    const key = item.matchKey || item.id;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { ...item, offers: [...item.offers] });
      continue;
    }

    for (const offer of item.offers) {
      const idx = existing.offers.findIndex(
        (o) => o.retailer.toLowerCase() === offer.retailer.toLowerCase()
      );
      if (idx === -1) existing.offers.push(offer);
      else if (offer.price > 0 && offer.price < existing.offers[idx].price) {
        existing.offers[idx] = offer;
      }
    }

    const mergedImages = Array.from(new Set([...(existing.images ?? []), ...(item.images ?? [])]));
    existing.images = mergedImages;
    if (!existing.image_url && mergedImages[0]) {
      existing.image_url = mergedImages[0];
      existing.imageUrl = mergedImages[0];
    }
  }

  return Array.from(map.values()).map((product) => {
    const sorted = product.offers
      .filter((o) => Number.isFinite(o.price) && o.price > 0)
      .sort((a, b) => a.price - b.price);
    if (sorted.length === 0) return product;

    const best = sorted[0];
    const high = sorted[sorted.length - 1];
    const diff = sorted.length >= 2 ? Math.max(0, high.price - best.price) : 0;
    const pct = sorted.length >= 2 && high.price > 0 ? Math.round((diff / high.price) * 100) : 0;

    return {
      ...product,
      offers: sorted.map((o, i) => ({
        ...o,
        badge: sorted.length >= 2 && i === 0 && diff > 0 ? 'Lowest Verified Price' : o.badge,
      })),
      price: best.price,
      bestPrice: best.price,
      highestPrice: high.price,
      potentialSavings: Math.round(diff * 100) / 100,
      savingsPercent: pct,
      bestRetailer: best.retailer,
      store: best.retailer,
      productUrl: best.url ?? product.productUrl,
      dataSourceLabel:
        sorted.length > 1
          ? `Live · ${sorted.length} matched store offers`
          : `Live · ${best.retailer}`,
    };
  });
}

function getClientKey(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return `ip:${cfIp}`;
  const fwd = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (fwd) return `ip:${fwd}`;
  return 'ip:public';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  const body = await req.json().catch(() => ({}));

  // Honest status probe — only marks Connected when credentials are present
  if (body.action === 'status') {
    const amzConfigured = hasAmazonCredentials();
    const fkConfigured = hasFlipkartCredentials();
    const serpConfigured = Boolean(Deno.env.get('SERPAPI_API_KEY')?.trim());
    return jsonResponse({
      amazonConfigured: amzConfigured,
      flipkartConfigured: fkConfigured,
      serpapiConfigured: serpConfigured,
      amazonStatus: amzConfigured ? 'credentials_present' : 'missing_credentials',
      flipkartStatus: fkConfigured ? 'credentials_present' : 'missing_credentials',
      serpapiStatus: serpConfigured ? 'credentials_present' : 'missing_credentials',
      overallLabel:
        amzConfigured || fkConfigured || serpConfigured
          ? 'Live API Configured'
          : 'Sample Data Mode',
      checkedAt: new Date().toISOString(),
    });
  }

  const query = typeof body.query === 'string' ? body.query.trim().slice(0, 160) : '';
  if (!query) {
    return jsonResponse({ error: 'Search query is required', products: [], totalResults: 0 }, 400);
  }

  const rate = checkRateLimit(getClientKey(req));
  if (!rate.allowed) {
    return jsonResponse(
      {
        error: `Rate limit reached. Retry in ${rate.retryAfterSeconds}s.`,
        code: 'RATE_LIMITED',
        overallStatus: 'Live Prices Unavailable',
        products: [],
      },
      429
    );
  }

  const cacheKey = `mkt:${query.toLowerCase()}`;
  const cached = getCachedProducts(cacheKey, 'all', 1);
  if (cached) {
    return jsonResponse({
      query,
      mode: 'live',
      cacheHit: true,
      isLiveData: true,
      overallStatus: 'Live API Connected',
      products: cached,
      totalResults: cached.length,
    });
  }

  const [amzRes, fkRes] = await Promise.all([
    searchAmazonIndia(query, 10),
    searchFlipkart(query, 10),
  ]);

  let combined: UniversalProduct[] = [...amzRes.products, ...fkRes.products];
  let serpapiStatus: MarketplaceApiStatus = Deno.env.get('SERPAPI_API_KEY')?.trim()
    ? 'connected'
    : 'missing_credentials';

  // If direct Amazon/Flipkart credentials are missing or returned 0 items,
  // use configured authorized SerpApi Google Shopping India as supplemental live source.
  let usedSupplemental = false;
  if (combined.length === 0) {
    const { provider } = getProviderRegistryStatus();
    if (provider) {
      try {
        const serpItems = await provider.searchProducts({ query, page: 1, pageSize: 40 });
        combined = serpItems;
        serpapiStatus = 'connected';
        usedSupplemental = true;
      } catch {
        serpapiStatus = 'unavailable';
      }
    }
  }

  const merged = mergeEquivalentProducts(combined);
  if (merged.length > 0) {
    setCachedProducts(cacheKey, 'all', 1, merged);
  }

  const hasAuthErr = amzRes.status === 'auth_error' || fkRes.status === 'auth_error';
  const anyConnected =
    amzRes.status === 'connected' ||
    fkRes.status === 'connected' ||
    (usedSupplemental && serpapiStatus === 'connected');

  const overallStatus = anyConnected
    ? 'Live API Connected'
    : hasAuthErr
      ? 'API Authentication Error'
      : amzRes.status === 'missing_credentials' &&
          fkRes.status === 'missing_credentials' &&
          serpapiStatus === 'missing_credentials'
        ? 'Sample Data Mode'
        : 'Live Prices Unavailable';

  return jsonResponse({
    query,
    mode: anyConnected ? 'live' : 'unconfigured',
    isLiveData: anyConnected,
    overallStatus,
    amazon: { status: amzRes.status, count: amzRes.products.length, message: amzRes.message },
    flipkart: { status: fkRes.status, count: fkRes.products.length, message: fkRes.message },
    serpapi: { status: serpapiStatus, usedAsSupplemental: usedSupplemental },
    fetchedAt: new Date().toISOString(),
    products: merged,
    totalResults: merged.length,
    note: anyConnected
      ? usedSupplemental
        ? 'Direct Amazon/Flipkart API credentials not set — showing live verified results via SerpApi Google Shopping (India).'
        : 'Live results directly from official Amazon India & Flipkart APIs.'
      : amzRes.message || fkRes.message || 'Live marketplace APIs unavailable.',
  });
});
