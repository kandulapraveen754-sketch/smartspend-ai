import type { MarketplaceApiStatus } from './amazon-client.ts';
import type { ProductOffer, UniversalProduct } from './price-adapter.ts';
import { buildMatchKey } from './price-adapter.ts';

export interface FlipkartSearchResult {
  marketplace: 'Flipkart';
  status: MarketplaceApiStatus;
  products: UniversalProduct[];
  message?: string;
}

export function hasFlipkartCredentials(): boolean {
  return Boolean(
    Deno.env.get('FLIPKART_AFFILIATE_ID')?.trim() &&
      Deno.env.get('FLIPKART_AFFILIATE_TOKEN')?.trim()
  );
}

/**
 * Official Flipkart Affiliate Product Search API v1.0 integration.
 * Endpoint: https://affiliate-api.flipkart.net/affiliate/1.0/search.json
 * Headers:  Fk-Affiliate-Id, Fk-Affiliate-Token
 */
export async function searchFlipkart(
  query: string,
  resultCount = 10
): Promise<FlipkartSearchResult> {
  const affiliateId = Deno.env.get('FLIPKART_AFFILIATE_ID')?.trim();
  const affiliateToken = Deno.env.get('FLIPKART_AFFILIATE_TOKEN')?.trim();

  if (!affiliateId || !affiliateToken) {
    return {
      marketplace: 'Flipkart',
      status: 'missing_credentials',
      products: [],
      message:
        'Missing FLIPKART_AFFILIATE_ID and/or FLIPKART_AFFILIATE_TOKEN in Supabase Edge Function Secrets.',
    };
  }

  const url = new URL('https://affiliate-api.flipkart.net/affiliate/1.0/search.json');
  url.searchParams.set('query', query.trim());
  url.searchParams.set('resultCount', String(Math.min(10, Math.max(1, resultCount))));

  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Fk-Affiliate-Id': affiliateId,
        'Fk-Affiliate-Token': affiliateToken,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (res.status === 401 || res.status === 403) {
      return {
        marketplace: 'Flipkart',
        status: 'auth_error',
        products: [],
        message: 'Flipkart Affiliate API rejected Fk-Affiliate-Id or Fk-Affiliate-Token.',
      };
    }

    if (!res.ok) {
      return {
        marketplace: 'Flipkart',
        status: 'unavailable',
        products: [],
        message: `Flipkart API returned HTTP ${res.status}.`,
      };
    }

    const data = await res.json().catch(() => ({} as Record<string, unknown>));
    const rawProducts = Array.isArray(data.products) ? data.products : [];
    const nowIso = new Date().toISOString();

    const products: UniversalProduct[] = [];
    for (const raw of rawProducts) {
      const entry = raw as Record<string, unknown>;
      const base = entry.productBaseInfoV1 as Record<string, unknown> | undefined;
      if (!base) continue;

      const productId = String(base.productId ?? '');
      const title = typeof base.title === 'string' ? base.title.trim() : '';
      const special = base.flipkartSpecialPrice as Record<string, unknown> | undefined;
      const selling = base.flipkartSellingPrice as Record<string, unknown> | undefined;
      const mrp = base.maximumRetailPrice as Record<string, unknown> | undefined;

      const price = Number(special?.amount ?? selling?.amount ?? mrp?.amount ?? 0);
      const originalPrice = Number(mrp?.amount ?? 0);
      if (!title || price <= 0) continue;

      const imgUrls = base.imageUrls as Record<string, unknown> | undefined;
      const imgUrl =
        typeof imgUrls?.['800x800'] === 'string'
          ? (imgUrls['800x800'] as string)
          : typeof imgUrls?.['400x400'] === 'string'
            ? (imgUrls['400x400'] as string)
            : typeof imgUrls?.['200x200'] === 'string'
              ? (imgUrls['200x200'] as string)
              : null;

      const brand = typeof base.productBrand === 'string' ? base.productBrand : undefined;
      const catPath = typeof base.categoryPath === 'string' ? base.categoryPath : '';
      const category = catPath.split('>').pop()?.trim() || 'General Retail';
      const inStock = Boolean(base.inStock);
      const productUrl = typeof base.productUrl === 'string' ? base.productUrl : undefined;
      const discountPct =
        originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : undefined;
      const attrs = (base.attributes as Record<string, unknown> | undefined) ?? {};
      const model = typeof attrs.modelNumber === 'string' ? attrs.modelNumber : undefined;

      const offer: ProductOffer = {
        retailer: 'Flipkart',
        marketplace: 'Flipkart',
        seller: 'Flipkart',
        price,
        originalPrice: originalPrice > price ? originalPrice : undefined,
        currency: 'INR',
        discountPercent: discountPct,
        discountLabel: discountPct ? `${discountPct}% off` : undefined,
        inStock,
        availabilityText: inStock ? 'In stock' : 'Out of stock',
        url: productUrl,
        providerId: 'flipkart-affiliate-api',
        verificationStatus: 'verified',
        isVerified: true,
        isDemoData: false,
        lastVerifiedAt: nowIso,
      };

      products.push({
        id: `fk-${productId}`,
        externalId: productId,
        matchKey: buildMatchKey(title),
        title,
        name: title,
        brand,
        model,
        category,
        image_url: imgUrl,
        imageUrl: imgUrl,
        images: imgUrl ? [imgUrl] : [],
        specs: [],
        currency: 'INR',
        price,
        originalPrice: originalPrice > price ? originalPrice : undefined,
        discountPercent: discountPct,
        store: 'Flipkart',
        marketplace: 'Flipkart',
        availability: offer.availabilityText,
        inStock,
        productUrl,
        sourceUrl: productUrl,
        dataProvider: 'Flipkart Affiliate Product API',
        verificationStatus: 'verified',
        isDemoData: false,
        dataSourceLabel: 'Live · Flipkart Affiliate API',
        lastUpdatedAt: nowIso,
        lastVerifiedAt: nowIso,
        offers: [offer],
        bestPrice: price,
        highestPrice: price,
        potentialSavings: 0,
        savingsPercent: 0,
        bestRetailer: 'Flipkart',
      });
    }

    return {
      marketplace: 'Flipkart',
      status: 'connected',
      products,
    };
  } catch (err) {
    return {
      marketplace: 'Flipkart',
      status: 'unavailable',
      products: [],
      message: err instanceof Error ? err.message : 'Network error calling Flipkart Affiliate API.',
    };
  }
}
