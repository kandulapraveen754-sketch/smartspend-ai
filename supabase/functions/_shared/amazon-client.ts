import type { ProductOffer, UniversalProduct } from './price-adapter.ts';
import { buildMatchKey } from './price-adapter.ts';

export type MarketplaceApiStatus =
  | 'connected'
  | 'missing_credentials'
  | 'auth_error'
  | 'unavailable';

export interface MarketplaceSearchResult {
  marketplace: 'Amazon India';
  status: MarketplaceApiStatus;
  products: UniversalProduct[];
  message?: string;
}

const textEncoder = new TextEncoder();

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(message: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', textEncoder.encode(message));
  return toHex(hash);
}

async function hmacSha256(key: ArrayBuffer | Uint8Array, message: string): Promise<ArrayBuffer> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return crypto.subtle.sign('HMAC', cryptoKey, textEncoder.encode(message));
}

async function getSignatureKey(
  secretKey: string,
  dateStamp: string,
  region: string,
  service: string
): Promise<ArrayBuffer> {
  const kDate = await hmacSha256(textEncoder.encode(`AWS4${secretKey}`), dateStamp);
  const kRegion = await hmacSha256(kDate, region);
  const kService = await hmacSha256(kRegion, service);
  return hmacSha256(kService, 'aws4_request');
}

export function hasAmazonCredentials(): boolean {
  return Boolean(
    Deno.env.get('AMAZON_ACCESS_KEY')?.trim() &&
      Deno.env.get('AMAZON_SECRET_KEY')?.trim() &&
      Deno.env.get('AMAZON_PARTNER_TAG')?.trim()
  );
}

/**
 * Official Amazon India PA-API 5.0 / Creators API SearchItems integration
 * signed with AWS SigV4 using Web Crypto (zero external dependencies).
 *
 * Server-side env vars required:
 *   AMAZON_ACCESS_KEY
 *   AMAZON_SECRET_KEY
 *   AMAZON_PARTNER_TAG   (e.g. yourtag-21)
 *   AMAZON_MARKETPLACE   (optional, default: www.amazon.in)
 *   AMAZON_REGION        (optional, default: eu-west-1)
 */
export async function searchAmazonIndia(
  query: string,
  itemCount = 10
): Promise<MarketplaceSearchResult> {
  const accessKey = Deno.env.get('AMAZON_ACCESS_KEY')?.trim();
  const secretKey = Deno.env.get('AMAZON_SECRET_KEY')?.trim();
  const partnerTag = Deno.env.get('AMAZON_PARTNER_TAG')?.trim();
  const marketplace = Deno.env.get('AMAZON_MARKETPLACE')?.trim() || 'www.amazon.in';
  const region = Deno.env.get('AMAZON_REGION')?.trim() || 'eu-west-1';
  const host = 'webservices.amazon.in';
  const path = '/paapi5/searchitems';
  const service = 'ProductAdvertisingAPI';

  if (!accessKey || !secretKey || !partnerTag) {
    return {
      marketplace: 'Amazon India',
      status: 'missing_credentials',
      products: [],
      message:
        'Missing AMAZON_ACCESS_KEY, AMAZON_SECRET_KEY, and/or AMAZON_PARTNER_TAG in Supabase Edge Function Secrets.',
    };
  }

  const payload = JSON.stringify({
    Keywords: query.trim(),
    SearchIndex: 'All',
    ItemCount: Math.min(10, Math.max(1, itemCount)),
    PartnerTag: partnerTag,
    PartnerType: 'Associates',
    Marketplace: marketplace,
    Resources: [
      'Images.Primary.Large',
      'Images.Primary.Medium',
      'ItemInfo.Title',
      'ItemInfo.ByLineInfo',
      'ItemInfo.Classifications',
      'ItemInfo.Features',
      'Offers.Listings.Price',
      'Offers.Listings.SavingBasis',
      'Offers.Listings.Availability.Message',
    ],
  });

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const target = 'com.amazon.paapi5.v1.ProductAdvertisingAPIv1.SearchItems';
  const contentType = 'application/json; charset=utf-8';

  const canonicalHeaders =
    `content-encoding:amz-1.0\n` +
    `content-type:${contentType}\n` +
    `host:${host}\n` +
    `x-amz-date:${amzDate}\n` +
    `x-amz-target:${target}\n`;
  const signedHeaders = 'content-encoding;content-type;host;x-amz-date;x-amz-target';
  const payloadHash = await sha256Hex(payload);
  const canonicalRequest = [
    'POST',
    path,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    await sha256Hex(canonicalRequest),
  ].join('\n');

  const signingKey = await getSignatureKey(secretKey, dateStamp, region, service);
  const signature = toHex(await hmacSha256(signingKey, stringToSign));
  const authorization = `AWS4-HMAC-SHA256 Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  try {
    const res = await fetch(`https://${host}${path}`, {
      method: 'POST',
      headers: {
        'Content-Encoding': 'amz-1.0',
        'Content-Type': contentType,
        Host: host,
        'X-Amz-Date': amzDate,
        'X-Amz-Target': target,
        Authorization: authorization,
      },
      body: payload,
      signal: AbortSignal.timeout(10000),
    });

    const data = await res.json().catch(() => ({} as Record<string, unknown>));

    if (res.status === 401 || res.status === 403) {
      return {
        marketplace: 'Amazon India',
        status: 'auth_error',
        products: [],
        message: 'Amazon India API rejected credentials or account is not yet eligible for PA-API/Creators API.',
      };
    }

    if (!res.ok) {
      const errArr = Array.isArray(data.Errors) ? data.Errors : [];
      const firstCode = String((errArr[0] as Record<string, unknown> | undefined)?.Code ?? '');
      const isAuth = /InvalidSignature|UnrecognizedClient|AccessDenied|InvalidAssociate/i.test(firstCode);
      return {
        marketplace: 'Amazon India',
        status: isAuth ? 'auth_error' : 'unavailable',
        products: [],
        message: `Amazon API error (HTTP ${res.status}): ${firstCode || 'Request failed'}`,
      };
    }

    const searchResult = data.SearchResult as Record<string, unknown> | undefined;
    const rawItems = Array.isArray(searchResult?.Items) ? searchResult!.Items : [];
    const nowIso = new Date().toISOString();

    const products: UniversalProduct[] = [];
    for (const raw of rawItems) {
      const item = raw as Record<string, unknown>;
      const asin = String(item.ASIN ?? '');
      const itemInfo = item.ItemInfo as Record<string, unknown> | undefined;
      const titleObj = itemInfo?.Title as Record<string, unknown> | undefined;
      const title = typeof titleObj?.DisplayValue === 'string' ? titleObj.DisplayValue.trim() : '';
      const offers = item.Offers as Record<string, unknown> | undefined;
      const listings = Array.isArray(offers?.Listings) ? offers!.Listings : [];
      const firstListing = listings[0] as Record<string, unknown> | undefined;
      const priceObj = firstListing?.Price as Record<string, unknown> | undefined;
      const savingObj = firstListing?.SavingBasis as Record<string, unknown> | undefined;
      const price = Number(priceObj?.Amount ?? 0);
      const originalPrice = Number(savingObj?.Amount ?? 0);

      if (!title || price <= 0) continue;

      const byLine = itemInfo?.ByLineInfo as Record<string, unknown> | undefined;
      const brandObj = byLine?.Brand as Record<string, unknown> | undefined;
      const brand = typeof brandObj?.DisplayValue === 'string' ? brandObj.DisplayValue : undefined;

      const classObj = itemInfo?.Classifications as Record<string, unknown> | undefined;
      const catObj = classObj?.ProductGroup as Record<string, unknown> | undefined;
      const category = typeof catObj?.DisplayValue === 'string' ? catObj.DisplayValue : 'General Retail';

      const imagesObj = item.Images as Record<string, unknown> | undefined;
      const primaryImg = imagesObj?.Primary as Record<string, unknown> | undefined;
      const largeImg = primaryImg?.Large as Record<string, unknown> | undefined;
      const medImg = primaryImg?.Medium as Record<string, unknown> | undefined;
      const imgUrl =
        typeof largeImg?.URL === 'string'
          ? largeImg.URL
          : typeof medImg?.URL === 'string'
            ? medImg.URL
            : null;

      const availObj = firstListing?.Availability as Record<string, unknown> | undefined;
      const availMsg = typeof availObj?.Message === 'string' ? availObj.Message : 'Check Amazon.in';
      const detailUrl = typeof item.DetailPageURL === 'string' ? item.DetailPageURL : undefined;
      const discountPct =
        originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : undefined;

      const offer: ProductOffer = {
        retailer: 'Amazon India',
        marketplace: 'Amazon India',
        seller: 'Amazon India',
        price,
        originalPrice: originalPrice > price ? originalPrice : undefined,
        currency: 'INR',
        discountPercent: discountPct,
        discountLabel: discountPct ? `${discountPct}% off` : undefined,
        inStock: !availMsg.toLowerCase().includes('unavailable') && !availMsg.toLowerCase().includes('out of stock'),
        availabilityText: availMsg,
        url: detailUrl,
        providerId: 'amazon-paapi-in',
        verificationStatus: 'verified',
        isVerified: true,
        isDemoData: false,
        lastVerifiedAt: nowIso,
      };

      products.push({
        id: `amz-${asin}`,
        externalId: asin,
        matchKey: buildMatchKey(title),
        title,
        name: title,
        brand,
        category,
        image_url: imgUrl,
        imageUrl: imgUrl,
        images: imgUrl ? [imgUrl] : [],
        specs: [],
        currency: 'INR',
        price,
        originalPrice: originalPrice > price ? originalPrice : undefined,
        discountPercent: discountPct,
        store: 'Amazon India',
        marketplace: 'Amazon India',
        availability: availMsg,
        inStock: offer.inStock,
        productUrl: detailUrl,
        sourceUrl: detailUrl,
        dataProvider: 'Amazon India Creators / PA-API',
        verificationStatus: 'verified',
        isDemoData: false,
        dataSourceLabel: 'Live · Amazon India API',
        lastUpdatedAt: nowIso,
        lastVerifiedAt: nowIso,
        offers: [offer],
        bestPrice: price,
        highestPrice: price,
        potentialSavings: 0,
        savingsPercent: 0,
        bestRetailer: 'Amazon India',
      });
    }

    return {
      marketplace: 'Amazon India',
      status: 'connected',
      products,
    };
  } catch (err) {
    return {
      marketplace: 'Amazon India',
      status: 'unavailable',
      products: [],
      message: err instanceof Error ? err.message : 'Network error calling Amazon India API.',
    };
  }
}
