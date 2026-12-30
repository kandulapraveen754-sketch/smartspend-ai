import { fetchWithRetry, normalizeCatalogRecord } from '../types.mjs';

/**
 * SerpApi Google Shopping India Adapter — SUPPLEMENTAL live search / targeted sync ONLY.
 * NOT a substitute for a 100,000+ bulk marketplace catalog feed (quota-limited).
 *
 * Required server-side environment variable:
 *   SERPAPI_API_KEY
 */
export const serpapiProvider = {
  id: 'serpapi-google-shopping-in',
  displayName: 'SerpApi Google Shopping India (Supplemental)',
  dataSourceType: 'live',

  isConfigured() {
    return Boolean(process.env.SERPAPI_API_KEY?.trim());
  },

  missingConfigMessage() {
    return 'Missing SERPAPI_API_KEY in server environment.';
  },

  async *fetchProducts({ query, category = 'General Retail', cursor, maxRecords = 40 }) {
    if (!this.isConfigured()) throw new Error(this.missingConfigMessage());
    if (!query || !query.trim()) throw new Error('SerpApi supplemental sync requires --query "<search term>"');

    let start = Number(cursor) || 0;
    let processed = 0;

    while (processed < maxRecords) {
      const url = new URL('https://serpapi.com/search.json');
      url.searchParams.set('engine', 'google_shopping');
      url.searchParams.set('q', query.trim());
      url.searchParams.set('gl', 'in');
      url.searchParams.set('hl', 'en');
      url.searchParams.set('google_domain', 'google.co.in');
      url.searchParams.set('start', String(start));
      url.searchParams.set('api_key', process.env.SERPAPI_API_KEY.trim());

      const res = await fetchWithRetry(url.toString());
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || payload.error) {
        throw new Error(`SerpApi error (HTTP ${res.status}): ${payload.error || 'Unknown error'}`);
      }

      const items = Array.isArray(payload.shopping_results) ? payload.shopping_results : [];
      if (items.length === 0) break;

      const batch = [];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const rawSource = String(it.source || 'Retailer');
        const merchant = rawSource.toLowerCase().includes('amazon')
          ? 'Amazon India'
          : rawSource.toLowerCase().includes('flipkart')
            ? 'Flipkart'
            : rawSource;

        const normalized = normalizeCatalogRecord({
          provider: this.id,
          external_product_id: String(it.product_id || `${query}-${start}-${i}`),
          title: it.title,
          brand: typeof it.title === 'string' ? it.title.trim().split(/\s+/)[0] : null,
          category_name: category,
          merchant,
          price_amount: it.extracted_price ?? it.price,
          original_price: it.extracted_old_price ?? it.old_price,
          currency: 'INR',
          product_url: it.product_link || it.link,
          availability: String(it.availability || 'Check store'),
          in_stock: !String(it.availability || '').toLowerCase().includes('out of stock'),
          rating: it.rating,
          review_count: it.reviews,
          specifications: it.delivery ? { delivery: it.delivery } : {},
          data_source_type: 'live',
        });

        if (normalized) {
          batch.push(normalized);
          processed += 1;
          if (processed >= maxRecords) break;
        }
      }

      start += items.length;
      yield { batch, nextCursor: items.length < 10 ? null : String(start) };
      if (items.length < 10) break;
    }
  },
};
