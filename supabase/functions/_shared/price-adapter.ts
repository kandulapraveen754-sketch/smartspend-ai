export type VerificationStatus = 'verified' | 'demo' | 'manual' | 'unverified';
export type CatalogDataMode = 'live' | 'demo' | 'unconfigured';

export type SearchErrorCode =
  | 'AUTH_REQUIRED'
  | 'FUNCTION_NOT_DEPLOYED'
  | 'MISSING_SERPAPI_KEY'
  | 'INVALID_SERPAPI_KEY'
  | 'QUOTA_EXCEEDED'
  | 'RATE_LIMITED'
  | 'PROVIDER_TIMEOUT'
  | 'PROVIDER_ERROR'
  | 'NO_RESULTS';

export class ProviderError extends Error {
  constructor(
    public readonly code: SearchErrorCode,
    message: string,
    public readonly httpStatus: number = 502,
    public readonly retryAfterSeconds?: number
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}

export interface ProductOffer {
  retailer: string;
  marketplace?: string;
  price: number;
  originalPrice?: number;
  currency: string;
  discountLabel?: string;
  discountPercent?: number;
  inStock: boolean;
  availabilityText?: string;
  deliveryInfo?: string;
  warranty?: string;
  seller?: string;
  rating?: number;
  reviewCount?: number;
  badge?: string;
  url?: string;
  providerId: string;
  verificationStatus: VerificationStatus;
  isVerified: boolean;
  isDemoData: boolean;
  lastVerifiedAt?: string;
}

export interface UniversalProduct {
  id: string;
  externalId?: string;
  matchKey?: string;
  title: string;
  name: string;
  brand?: string;
  model?: string;
  sku?: string;
  gtin?: string;
  category: string;
  subcategory?: string;
  description?: string;
  image_url: string | null;
  imageUrl: string | null;
  images: string[];
  specs: string[];
  attributes?: Record<string, string | number | boolean | null>;
  currency: string;
  price?: number;
  originalPrice?: number;
  discountPercent?: number;
  store?: string;
  marketplace?: string;
  seller?: string;
  rating?: number;
  reviewCount?: number;
  availability?: string;
  inStock?: boolean;
  deliveryInfo?: string;
  warranty?: string;
  productUrl?: string;
  sourceUrl?: string;
  dataProvider: string;
  verificationStatus: VerificationStatus;
  isDemoData: boolean;
  dataSourceLabel: string;
  lastUpdatedAt: string;
  lastVerifiedAt?: string;
  disclaimer?: string;
  recommendation?: string;
  offers: ProductOffer[];
  bestPrice: number;
  highestPrice: number;
  potentialSavings: number;
  savingsPercent: number;
  bestRetailer: string;
}

export interface UniversalSearchParams {
  query: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  minRating?: number;
  sortBy?: 'relevance' | 'price_asc' | 'price_desc';
  page?: number;
  pageSize?: number;
}

export interface ProviderStatusInfo {
  activeProvider: string;
  mode: CatalogDataMode;
  isLiveData: boolean;
  configuredProviders: string[];
  recommendedProvider: string;
  setupSummary: string;
}

export const SUPPORTED_RETAILERS = [
  'Amazon India',
  'Flipkart',
  'Myntra',
  'Croma',
  'Reliance Digital',
  'BigBasket',
  'Tata 1mg',
  'FirstCry',
  'IKEA India',
];

// ============================================================================
// In-memory isolate cache (reduces SerpApi consumption) & per-user rate limit
// ============================================================================
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_CACHE_ENTRIES = 120;
const responseCache = new Map<string, { expiresAt: number; data: UniversalProduct[] }>();

const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_MAX_REQUESTS = 20;
const userRateMap = new Map<string, number[]>();

export function checkRateLimit(userId: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const prev = (userRateMap.get(userId) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (prev.length >= RATE_MAX_REQUESTS) {
    const oldest = prev[0];
    const retryAfter = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000));
    userRateMap.set(userId, prev);
    return { allowed: false, retryAfterSeconds: retryAfter };
  }
  prev.push(now);
  userRateMap.set(userId, prev);
  return { allowed: true };
}

function getCacheKey(query: string, category: string | undefined, page: number): string {
  return `${query.trim().toLowerCase()}|${(category ?? 'all').toLowerCase()}|p${page}`;
}

export function getCachedProducts(
  query: string,
  category: string | undefined,
  page: number
): UniversalProduct[] | null {
  const key = getCacheKey(query, category, page);
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry.data;
}

export function setCachedProducts(
  query: string,
  category: string | undefined,
  page: number,
  data: UniversalProduct[]
): void {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = responseCache.keys().next().value;
    if (firstKey) responseCache.delete(firstKey);
  }
  responseCache.set(getCacheKey(query, category, page), {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data,
  });
}

// ============================================================================
// Normalization & Identical Product Matching (brand + model + variant)
// ============================================================================
function parseInrPrice(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return Math.round(raw * 100) / 100;
  if (typeof raw !== 'string') return 0;
  const cleaned = raw.replace(/,/g, '').match(/\d+(?:\.\d{1,2})?/);
  if (!cleaned) return 0;
  const num = Number(cleaned[0]);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

export function normalizeMarketplaceName(source: string): string {
  const s = source.trim().toLowerCase();
  if (s.includes('amazon')) return 'Amazon India';
  if (s.includes('flipkart')) return 'Flipkart';
  if (s.includes('myntra')) return 'Myntra';
  if (s.includes('croma')) return 'Croma';
  if (s.includes('reliance digital') || s.includes('reliancedigital')) return 'Reliance Digital';
  if (s.includes('bigbasket') || s.includes('big basket')) return 'BigBasket';
  if (s.includes('1mg')) return 'Tata 1mg';
  if (s.includes('firstcry')) return 'FirstCry';
  if (s.includes('ikea')) return 'IKEA India';
  if (s.includes('jiomart')) return 'JioMart';
  if (s.includes('meesho')) return 'Meesho';
  if (s.includes('ajio')) return 'AJIO';
  if (s.includes('nykaa')) return 'Nykaa';
  if (s.includes('vijay sales')) return 'Vijay Sales';
  return source.trim() || 'Authorized Retailer';
}

function guessBrand(title: string): string | undefined {
  const first = title.trim().split(/\s+/)[0]?.replace(/[^a-zA-Z0-9+-]/g, '');
  if (!first || first.length < 2 || /^\d+$/.test(first)) return undefined;
  const noise = new Set(['the', 'new', 'buy', 'best', 'original', 'generic', 'pack', 'set']);
  if (noise.has(first.toLowerCase())) return undefined;
  return first;
}

function normalizeImageUrl(raw: unknown): string | undefined {
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    return normalizeImageUrl(obj.url ?? obj.link ?? obj.src);
  }
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  return undefined;
}

function extractProductImages(item: Record<string, unknown>): string[] {
  const candidates: Array<string | undefined> = [
    normalizeImageUrl(item.thumbnail),
    normalizeImageUrl(item.high_res_image),
    normalizeImageUrl(item.image),
    normalizeImageUrl(item.image_url),
    normalizeImageUrl(item.product_image),
    normalizeImageUrl(item.serpapi_thumbnail),
  ];
  if (Array.isArray(item.thumbnails)) {
    for (const t of item.thumbnails) candidates.push(normalizeImageUrl(t));
  }
  if (Array.isArray(item.images)) {
    for (const img of item.images) candidates.push(normalizeImageUrl(img));
  }
  return Array.from(new Set(candidates.filter((u): u is string => Boolean(u))));
}

const COLOUR_WORDS = new Set([
  'black', 'white', 'blue', 'silver', 'gold', 'green', 'red', 'pink',
  'purple', 'violet', 'grey', 'gray', 'orange', 'yellow', 'brown', 'beige',
  'titanium', 'graphite', 'starlight', 'midnight', 'navy', 'cream', 'rose',
]);

/**
 * Extracts distinguishing variant tokens (storage, RAM, screen size, colour, size, weight)
 * so different configurations (e.g., 128GB Black vs 256GB Blue, UK 8 vs UK 9) are NOT falsely merged.
 */
export function buildMatchKey(title: string): string {
  const normalized = title
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const stopWords = new Set([
    'with', 'and', 'for', 'the', 'new', 'in', 'of', 'by', 'from', 'online',
    'india', 'price', 'buy', 'series', 'edition', 'version', 'free', 'delivery',
    'warranty', 'original', 'latest', 'official', 'smart', 'phone', 'mobile',
  ]);

  const tokens = normalized
    .split(' ')
    .filter((t) => t.length >= 1 && !stopWords.has(t));

  const capacityTokens = tokens.filter((t) =>
    /^\d+(gb|tb|mb|kg|gm|g|ml|l|inch|in|cm|mm|w|mah|hz)$/.test(t)
  );
  const colourTokens = tokens.filter((t) => COLOUR_WORDS.has(t));
  const sizeTokens = tokens.filter((t) => /^(xs|s|m|l|xl|xxl|xxxl|uk\d+)$/.test(t));
  // Keep accessories (case, cover, skin, charger, etc.) strictly separate from core devices
  const accessoryTokens = tokens.filter((t) =>
    /^(case|cover|skin|wrap|protector|tempered|glass|charger|cable|adapter|sleeve|bag|stand|skinwrap|film|guard)$/.test(t)
  );
  const variantSet = new Set([...capacityTokens, ...colourTokens, ...sizeTokens, ...accessoryTokens]);
  const coreTokens = tokens
    .filter((t) => t.length >= 2 && !variantSet.has(t))
    .slice(0, 4);

  return [...coreTokens, ...Array.from(variantSet).sort()].join('-');
}

function extractVariantLabel(title: string): string | undefined {
  const matches = title.match(/\b(\d+\s?(?:GB|TB|kg|gm|g|ml|L|inch|"|W|mAh|Hz)|UK\s?\d+|(?:X?S|M|L|X{1,3}L))\b/gi);
  if (!matches || matches.length === 0) return undefined;
  return Array.from(new Set(matches.map((m) => m.replace(/\s+/g, '')))).slice(0, 3).join(' · ');
}

function inferAvailability(item: Record<string, unknown>): { inStock: boolean; text: string } {
  const raw = String(item.availability ?? item.stock_status ?? '').toLowerCase();
  if (raw.includes('out of stock') || raw.includes('sold out') || raw.includes('unavailable')) {
    return { inStock: false, text: 'Out of stock' };
  }
  if (raw.includes('in stock')) {
    return { inStock: true, text: 'In stock' };
  }
  return { inStock: true, text: 'Check store availability' };
}

/**
 * Groups matching equivalent product offers across Amazon India, Flipkart,
 * Croma, Reliance Digital, and other returned stores into comparison cards.
 * Only compares offers with the same brand + model + variant key.
 */
function groupMatchingOffers(items: UniversalProduct[]): UniversalProduct[] {
  const map = new Map<string, UniversalProduct>();

  for (const item of items) {
    const key = item.matchKey || item.id;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, item);
      continue;
    }

    // Merge distinct retailer offers (keep lowest price per retailer)
    const incomingOffer = item.offers[0];
    if (incomingOffer) {
      const idx = existing.offers.findIndex(
        (o) => o.retailer.toLowerCase() === incomingOffer.retailer.toLowerCase()
      );
      if (idx === -1) {
        existing.offers.push(incomingOffer);
      } else if (incomingOffer.price > 0 && incomingOffer.price < existing.offers[idx].price) {
        existing.offers[idx] = incomingOffer;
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
    const validOffers = product.offers
      .filter((o) => Number.isFinite(o.price) && o.price > 0)
      .sort((a, b) => a.price - b.price);

    if (validOffers.length === 0) return product;

    const best = validOffers[0];
    const high = validOffers[validOffers.length - 1];
    const diff = validOffers.length >= 2 ? Math.max(0, high.price - best.price) : 0;
    const pct = validOffers.length >= 2 && high.price > 0 ? Math.round((diff / high.price) * 100) : 0;

    // Badge ONLY when 2+ matching offers have valid prices
    const offersWithBadges = validOffers.map((o, i) => ({
      ...o,
      badge: validOffers.length >= 2 && i === 0 && diff > 0 ? 'Lowest Verified Price' : o.badge,
    }));

    return {
      ...product,
      offers: offersWithBadges,
      price: best.price,
      bestPrice: best.price,
      highestPrice: high.price,
      potentialSavings: Math.round(diff * 100) / 100,
      savingsPercent: pct,
      bestRetailer: best.retailer,
      store: best.retailer,
      productUrl: best.url ?? product.productUrl,
      dataSourceLabel:
        offersWithBadges.length > 1
          ? `Live · ${offersWithBadges.length} matching offers`
          : `Live · ${best.retailer}`,
    };
  });
}

// ============================================================================
// SerpApi Google Shopping India Provider
// ============================================================================
export class SerpApiGoogleShoppingProvider {
  readonly id = 'serpapi-google-shopping-in';
  readonly displayName = 'SerpApi Google Shopping (India)';
  readonly isLiveData = true;
  readonly mode: CatalogDataMode = 'live';

  constructor(private readonly apiKey: string) {}

  async searchProducts(input: UniversalSearchParams): Promise<UniversalProduct[]> {
    const query = input.query.trim();
    if (!query) return [];

    const page = Math.max(1, input.page ?? 1);
    const url = new URL('https://serpapi.com/search.json');
    url.searchParams.set('engine', 'google_shopping');
    url.searchParams.set('q', query);
    url.searchParams.set('gl', 'in');
    url.searchParams.set('hl', 'en');
    url.searchParams.set('google_domain', 'google.co.in');
    url.searchParams.set('start', String((page - 1) * 20));
    url.searchParams.set('api_key', this.apiKey);

    let res: Response;
    try {
      res = await fetch(url.toString(), {
        signal: AbortSignal.timeout(10000),
        headers: { Accept: 'application/json' },
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'TimeoutError') {
        throw new ProviderError(
          'PROVIDER_TIMEOUT',
          'Shopping data provider timed out. Please retry.',
          504
        );
      }
      throw new ProviderError(
        'PROVIDER_ERROR',
        'Could not reach SerpApi shopping provider.',
        502
      );
    }

    const payload = await res.json().catch(() => ({} as Record<string, unknown>));

    if (!res.ok || typeof payload.error === 'string') {
      const msg = String(payload.error ?? `HTTP ${res.status}`);
      const lower = msg.toLowerCase();

      if (res.status === 401 || res.status === 403 || lower.includes('invalid api key')) {
        throw new ProviderError(
          'INVALID_SERPAPI_KEY',
          'SERPAPI_API_KEY was rejected by SerpApi. Verify the secret value in Supabase Dashboard.',
          502
        );
      }
      if (
        res.status === 429 ||
        lower.includes('run out of searches') ||
        lower.includes('quota') ||
        lower.includes('rate limit')
      ) {
        throw new ProviderError(
          'QUOTA_EXCEEDED',
          'SerpApi monthly search quota or hourly rate limit is exhausted.',
          429
        );
      }
      throw new ProviderError('PROVIDER_ERROR', `SerpApi error: ${msg}`, 502);
    }

    const rawItems = Array.isArray(payload.shopping_results)
      ? payload.shopping_results
      : Array.isArray(payload.inline_shopping_results)
        ? payload.inline_shopping_results
        : [];
    const now = new Date().toISOString();

    const mapped = rawItems
      .map((item: Record<string, unknown>, idx: number): UniversalProduct | null => {
        const title = typeof item.title === 'string' ? item.title.trim() : '';
        if (!title) return null;

        const price =
          parseInrPrice(item.extracted_price) || parseInrPrice(item.price);
        if (price <= 0) return null;

        const oldPrice =
          parseInrPrice(item.extracted_old_price) || parseInrPrice(item.old_price);
        const discountPct =
          oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : undefined;

        const rawSource = typeof item.source === 'string' ? item.source : 'Retailer';
        const marketplace = normalizeMarketplaceName(rawSource);
        const seller = rawSource !== marketplace ? rawSource : marketplace;

        const images = extractProductImages(item);
        const thumb = images[0] ?? null;
        const productLink =
          typeof item.product_link === 'string' && item.product_link.startsWith('http')
            ? item.product_link
            : typeof item.link === 'string' && item.link.startsWith('http')
              ? item.link
              : undefined;

        const rating = typeof item.rating === 'number' ? item.rating : undefined;
        const reviews = typeof item.reviews === 'number' ? item.reviews : undefined;
        const delivery = typeof item.delivery === 'string' ? item.delivery : undefined;
        const avail = inferAvailability(item);
        const extId =
          typeof item.product_id === 'string' ? item.product_id : `serp-${page}-${idx}`;
        const brand = guessBrand(title);
        const model = extractVariantLabel(title);
        const matchKey = buildMatchKey(title);

        const offer: ProductOffer = {
          retailer: marketplace,
          marketplace,
          seller,
          price,
          originalPrice: oldPrice > price ? oldPrice : undefined,
          currency: 'INR',
          discountPercent: discountPct,
          discountLabel: discountPct ? `${discountPct}% off` : undefined,
          inStock: avail.inStock,
          availabilityText: avail.text,
          deliveryInfo: delivery,
          rating,
          reviewCount: reviews,
          url: productLink,
          providerId: this.id,
          verificationStatus: 'verified',
          isVerified: true,
          isDemoData: false,
          lastVerifiedAt: now,
        };

        return {
          id: `live-${extId}`,
          externalId: extId,
          matchKey,
          title,
          name: title,
          brand,
          model,
          category:
            input.category && input.category !== 'All' ? input.category : 'General Retail',
          description: typeof item.snippet === 'string' ? item.snippet : undefined,
          image_url: thumb,
          imageUrl: thumb,
          images,
          specs: [
            ...(delivery ? [delivery] : []),
            ...(typeof item.tag === 'string' ? [item.tag] : []),
          ],
          attributes: {
            source: rawSource,
            marketplace,
            delivery: delivery ?? null,
          },
          currency: 'INR',
          price,
          originalPrice: oldPrice > price ? oldPrice : undefined,
          discountPercent: discountPct,
          store: marketplace,
          marketplace,
          seller,
          rating,
          reviewCount: reviews,
          availability: avail.text,
          inStock: avail.inStock,
          deliveryInfo: delivery,
          productUrl: productLink,
          sourceUrl: productLink,
          dataProvider: this.displayName,
          verificationStatus: 'verified',
          isDemoData: false,
          dataSourceLabel: `Live · ${marketplace}`,
          lastUpdatedAt: now,
          lastVerifiedAt: now,
          offers: [offer],
          bestPrice: price,
          highestPrice: price,
          potentialSavings: 0,
          savingsPercent: 0,
          bestRetailer: marketplace,
        };
      })
      .filter((p: UniversalProduct | null): p is UniversalProduct => p !== null);

    return groupMatchingOffers(mapped);
  }
}

export function getProviderRegistryStatus(): {
  provider: SerpApiGoogleShoppingProvider | null;
  status: ProviderStatusInfo;
} {
  const serpKey = Deno.env.get('SERPAPI_API_KEY')?.trim();

  if (serpKey) {
    const provider = new SerpApiGoogleShoppingProvider(serpKey);
    return {
      provider,
      status: {
        activeProvider: provider.displayName,
        mode: 'live',
        isLiveData: true,
        configuredProviders: [provider.displayName],
        recommendedProvider: 'SerpApi Google Shopping (India, gl=in)',
        setupSummary: 'Live universal Indian shopping search is active.',
      },
    };
  }

  return {
    provider: null,
    status: {
      activeProvider: 'Unconfigured',
      mode: 'unconfigured',
      isLiveData: false,
      configuredProviders: [],
      recommendedProvider: 'SerpApi Google Shopping (India, gl=in)',
      setupSummary:
        'Add SERPAPI_API_KEY in Supabase Dashboard → Edge Functions → Secrets, then redeploy price-compare.',
    },
  };
}
