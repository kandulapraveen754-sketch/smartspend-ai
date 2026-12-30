import crypto from 'node:crypto';

/**
 * Normalized catalog record produced by every authorized provider adapter
 * (Flipkart Affiliate, Amazon Creators API, SerpApi supplemental, CSV/JSON Dataset).
 */
export function buildSlug(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'general';
}

const COLOUR_WORDS = new Set([
  'black', 'white', 'blue', 'silver', 'gold', 'green', 'red', 'pink',
  'purple', 'violet', 'grey', 'gray', 'orange', 'yellow', 'brown', 'beige',
  'titanium', 'graphite', 'starlight', 'midnight', 'navy', 'cream', 'rose', 'maroon',
]);

/**
 * Extracts distinguishing variant signature (storage, RAM, screen size, colour, apparel size, weight)
 * so different configurations (e.g., 128GB Black vs 256GB Blue, UK 8 vs UK 9) NEVER collapse.
 */
export function extractVariantSignature(title, explicitVariant) {
  const combined = `${title || ''} ${explicitVariant || ''}`.toLowerCase();
  const normalized = combined.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const tokens = normalized.split(' ').filter(Boolean);

  const capacities = tokens.filter((t) =>
    /^\d+(gb|tb|mb|kg|gm|g|ml|l|inch|in|cm|mm|w|mah|hz)$/.test(t)
  );
  const colours = tokens.filter((t) => COLOUR_WORDS.has(t));
  const sizes = tokens.filter((t) => /^(xs|s|m|l|xl|xxl|xxxl|uk\d+|us\d+)$/.test(t));

  return Array.from(new Set([...capacities, ...colours, ...sizes])).sort().join('-');
}

/**
 * Deterministic canonical key preserving brand + model + variant/capacity/size/color.
 */
export function buildCanonicalKey({ title, brand, model, variant, sku }) {
  if (sku && brand) {
    return `${buildSlug(brand)}-${buildSlug(sku)}`;
  }
  const stop = new Set([
    'with', 'and', 'for', 'the', 'new', 'in', 'of', 'by', 'from', 'online',
    'india', 'price', 'buy', 'series', 'edition', 'version', 'free', 'delivery',
    'warranty', 'original', 'latest', 'official', 'best', 'pack', 'set',
  ]);
  const baseText = `${brand || ''} ${model || ''} ${title || ''}`
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const variantSig = extractVariantSignature(title, variant);
  const variantParts = new Set(variantSig ? variantSig.split('-') : []);

  const core = baseText
    .split(' ')
    .filter((t) => t.length >= 2 && !stop.has(t) && !variantParts.has(t))
    .slice(0, 6);

  const uniqueCore = Array.from(new Set(core));
  const rawKey = [...uniqueCore, ...(variantSig ? [variantSig] : [])].join('-');
  if (!rawKey) {
    return `item-${crypto.createHash('sha1').update(String(title || '')).digest('hex').slice(0, 16)}`;
  }
  return rawKey.slice(0, 180);
}

export function parseNumericPrice(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.round(raw * 100) / 100;
  }
  if (typeof raw !== 'string') return 0;
  const cleaned = raw.replace(/[,₹$€£\s]/g, '').match(/\d+(?:\.\d{1,2})?/);
  if (!cleaned) return 0;
  const num = Number(cleaned[0]);
  return Number.isFinite(num) && num > 0 ? Math.round(num * 100) / 100 : 0;
}

export function normalizeCatalogRecord(raw) {
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 300) : '';
  const price_amount = parseNumericPrice(raw.price_amount ?? raw.price);
  const external_product_id = String(raw.external_product_id || '').trim().slice(0, 160);
  const provider = String(raw.provider || '').trim().slice(0, 64);

  if (!title || price_amount <= 0 || !external_product_id || !provider) {
    return null;
  }

  const brand = typeof raw.brand === 'string' && raw.brand.trim() ? raw.brand.trim().slice(0, 100) : null;
  const model = typeof raw.model === 'string' && raw.model.trim() ? raw.model.trim().slice(0, 100) : null;
  const variant =
    typeof raw.variant === 'string' && raw.variant.trim()
      ? raw.variant.trim().slice(0, 120)
      : extractVariantSignature(title, '') || null;

  const original = parseNumericPrice(raw.original_price);
  const ratingNum = Number(raw.rating);
  const reviewNum = Number(raw.review_count);
  const validUrl =
    typeof raw.product_url === 'string' && /^https?:\/\//i.test(raw.product_url.trim())
      ? raw.product_url.trim().slice(0, 1000)
      : null;

  const allowedSource = new Set(['live', 'synced', 'historical', 'demo']);
  const data_source_type = allowedSource.has(raw.data_source_type) ? raw.data_source_type : 'synced';

  return {
    canonical_key:
      typeof raw.canonical_key === 'string' && raw.canonical_key.trim()
        ? raw.canonical_key.trim().slice(0, 180)
        : buildCanonicalKey({ title, brand, model, variant, sku: raw.sku }),
    title,
    brand,
    category_name:
      typeof raw.category_name === 'string' && raw.category_name.trim()
        ? raw.category_name.trim().slice(0, 120)
        : 'General Retail',
    model,
    variant,
    specifications:
      raw.specifications && typeof raw.specifications === 'object' && !Array.isArray(raw.specifications)
        ? raw.specifications
        : {},
    provider,
    external_product_id,
    merchant:
      typeof raw.merchant === 'string' && raw.merchant.trim()
        ? raw.merchant.trim().slice(0, 100)
        : 'Authorized Retailer',
    price_amount,
    original_price: original > price_amount ? original : null,
    currency: typeof raw.currency === 'string' && raw.currency.trim() ? raw.currency.trim().toUpperCase().slice(0, 8) : 'INR',
    product_url: validUrl,
    availability:
      typeof raw.availability === 'string' && raw.availability.trim()
        ? raw.availability.trim().slice(0, 60)
        : 'unknown',
    in_stock: raw.in_stock !== false,
    rating: Number.isFinite(ratingNum) && ratingNum >= 0 && ratingNum <= 5 ? Math.round(ratingNum * 100) / 100 : null,
    review_count: Number.isFinite(reviewNum) && reviewNum >= 0 ? Math.round(reviewNum) : null,
    price_observed_at: raw.price_observed_at || new Date().toISOString(),
    data_source_type,
  };
}

export async function fetchWithRetry(url, options = {}, { retries = 3, baseDelayMs = 600 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        ...options,
        signal: options.signal ?? AbortSignal.timeout(20000),
      });
      if (res.status === 429 || res.status >= 500) {
        const retryAfter = Number(res.headers.get('retry-after')) || 0;
        if (attempt < retries) {
          const waitMs = Math.max(retryAfter * 1000, baseDelayMs * 2 ** attempt);
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, baseDelayMs * 2 ** attempt));
      }
    }
  }
  throw lastErr || new Error(`Failed request to ${url}`);
}
