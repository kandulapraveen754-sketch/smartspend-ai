import { fetchWithRetry, normalizeCatalogRecord } from '../types.mjs';

/**
 * Flipkart Affiliate API v1.0 Adapter (Authorized product feed only — NO scraping).
 * Docs: https://affiliate.flipkart.com/api-docs/
 *
 * Required server-side environment variables:
 *   FLIPKART_AFFILIATE_ID    (Your affiliate tracking ID)
 *   FLIPKART_AFFILIATE_TOKEN (Your affiliate API token)
 */
export const flipkartProvider = {
  id: 'flipkart-affiliate',
  displayName: 'Flipkart Affiliate Product Feed',
  dataSourceType: 'synced',

  isConfigured() {
    return Boolean(process.env.FLIPKART_AFFILIATE_ID?.trim() && process.env.FLIPKART_AFFILIATE_TOKEN?.trim());
  },

  missingConfigMessage() {
    return 'Missing FLIPKART_AFFILIATE_ID and/or FLIPKART_AFFILIATE_TOKEN. Apply at https://affiliate.flipkart.com to obtain authorized feed credentials.';
  },

  getHeaders() {
    return {
      'Fk-Affiliate-Id': process.env.FLIPKART_AFFILIATE_ID.trim(),
      'Fk-Affiliate-Token': process.env.FLIPKART_AFFILIATE_TOKEN.trim(),
      Accept: 'application/json',
    };
  },

  async discoverCategories() {
    if (!this.isConfigured()) throw new Error(this.missingConfigMessage());
    const id = process.env.FLIPKART_AFFILIATE_ID.trim();
    const res = await fetchWithRetry(`https://affiliate-api.flipkart.net/affiliate/api/${id}.json`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Flipkart category directory returned HTTP ${res.status}`);
    const data = await res.json();
    const listings = data?.apiGroups?.affiliate?.apiListings ?? {};
    return Object.entries(listings).map(([slug, entry]) => ({
      slug,
      name: slug.replace(/_/g, ' '),
      feedUrl: entry?.availableVariants?.['v1.1.0']?.get || entry?.availableVariants?.['v0.1.0']?.get || null,
    })).filter((c) => Boolean(c.feedUrl));
  },

  /**
   * Streams pages using Flipkart's `nextUrl` continuation token.
   */
  async *fetchProducts({ categoryUrl, cursor, maxRecords = 1000 }) {
    if (!this.isConfigured()) throw new Error(this.missingConfigMessage());
    let nextUrl = cursor || categoryUrl;
    let processed = 0;

    while (nextUrl && processed < maxRecords) {
      const res = await fetchWithRetry(nextUrl, { headers: this.getHeaders() });
      if (!res.ok) throw new Error(`Flipkart feed returned HTTP ${res.status} for ${nextUrl}`);
      const payload = await res.json();
      const rawProducts = Array.isArray(payload?.products) ? payload.products : [];
      if (rawProducts.length === 0) break;

      const batch = [];
      for (const item of rawProducts) {
        const base = item?.productBaseInfoV1;
        const spec = item?.categorySpecificInfoV1;
        if (!base) continue;

        const price = base?.flipkartSpecialPrice?.amount ?? base?.flipkartSellingPrice?.amount ?? base?.maximumRetailPrice?.amount;
        const origPrice = base?.maximumRetailPrice?.amount;
        const attrs = base?.attributes ?? {};
        const variantParts = [attrs.size, attrs.color, attrs.storage].filter(Boolean).join(' · ');

        const normalized = normalizeCatalogRecord({
          provider: this.id,
          external_product_id: base.productId,
          title: base.title,
          brand: base.productBrand,
          category_name: base.categoryPath?.split('>').pop()?.trim() || 'General',
          model: attrs.modelNumber || null,
          variant: variantParts || null,
          specifications: spec?.keySpecs ? { keySpecs: spec.keySpecs } : attrs,
          merchant: 'Flipkart',
          price_amount: price,
          original_price: origPrice,
          currency: base?.flipkartSellingPrice?.currency || 'INR',
          product_url: base.productUrl,
          availability: base.inStock ? 'In stock' : 'Out of stock',
          in_stock: Boolean(base.inStock),
          data_source_type: 'synced',
        });

        if (normalized) {
          batch.push(normalized);
          processed += 1;
          if (processed >= maxRecords) break;
        }
      }

      nextUrl = payload?.nextUrl || null;
      yield { batch, nextCursor: nextUrl };
    }
  },
};
