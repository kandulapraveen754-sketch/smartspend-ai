import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = 90;
const ipHits = new Map<string, number[]>();

function checkIpRateLimit(req: Request): boolean {
  const key =
    req.headers.get('cf-connecting-ip')?.trim() ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'public';
  const now = Date.now();
  const prev = (ipHits.get(key) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (prev.length >= RATE_MAX_REQUESTS) {
    ipHits.set(key, prev);
    return false;
  }
  prev.push(now);
  ipHits.set(key, prev);
  return true;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  if (!checkIpRateLimit(req)) {
    return jsonResponse({ error: 'Rate limit exceeded. Please wait a moment.', code: 'RATE_LIMITED' }, 429);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const sb = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });

  try {
    const body = await req.json().catch(() => ({}));
    const action = typeof body.action === 'string' ? body.action : 'search';

    if (action === 'facets') {
      const { data, error } = await sb.rpc('get_catalog_facets');
      if (error) {
        return jsonResponse({ error: error.message, code: 'CATALOG_UNAVAILABLE' }, 503);
      }
      return jsonResponse(data);
    }

    if (action === 'suggest') {
      const prefix = typeof body.prefix === 'string' ? body.prefix.trim().slice(0, 80) : '';
      if (!prefix) return jsonResponse({ suggestions: [] });
      const { data, error } = await sb.rpc('get_catalog_suggestions', {
        p_prefix: prefix,
        p_limit: Math.min(20, Math.max(1, Number(body.limit) || 8)),
      });
      if (error) return jsonResponse({ suggestions: [], error: error.message }, 200);
      return jsonResponse({ suggestions: data ?? [] });
    }

    const limit = Math.min(100, Math.max(1, Number(body.limit) || 50));
    const offset = Math.max(0, Number(body.offset) || 0);
    const query = typeof body.query === 'string' ? body.query.trim().slice(0, 160) : null;
    const categorySlug =
      typeof body.category === 'string' && body.category.trim() && body.category !== 'All'
        ? body.category.trim().slice(0, 80)
        : null;
    const brand =
      typeof body.brand === 'string' && body.brand.trim() && body.brand !== 'All'
        ? body.brand.trim().slice(0, 80)
        : null;
    const merchant =
      typeof body.merchant === 'string' && body.merchant.trim() && body.merchant !== 'All'
        ? body.merchant.trim().slice(0, 80)
        : null;
    const minPrice = typeof body.minPrice === 'number' && body.minPrice > 0 ? body.minPrice : null;
    const maxPrice = typeof body.maxPrice === 'number' && body.maxPrice > 0 ? body.maxPrice : null;
    const sort =
      body.sort === 'price_asc' || body.sort === 'price_desc' || body.sort === 'newest'
        ? body.sort
        : 'relevance';
    const sourceTypes =
      Array.isArray(body.sourceTypes) && body.sourceTypes.length > 0
        ? body.sourceTypes.filter((s: unknown) => typeof s === 'string')
        : null;

    const cursorPrice =
      body.cursor && typeof body.cursor.price === 'number' ? body.cursor.price : null;
    const cursorId =
      body.cursor && typeof body.cursor.id === 'string' ? body.cursor.id : null;

    const { data, error } = await sb.rpc('search_catalog_products', {
      p_query: query,
      p_category_slug: categorySlug,
      p_brand: brand,
      p_merchant: merchant,
      p_min_price: minPrice,
      p_max_price: maxPrice,
      p_source_types: sourceTypes,
      p_sort: sort,
      p_limit: limit,
      p_offset: offset,
      p_cursor_price: cursorPrice,
      p_cursor_id: cursorId,
    });

    if (error) {
      return jsonResponse(
        {
          error: error.message,
          code: 'CATALOG_UNAVAILABLE',
          total: 0,
          items: [],
          hasMore: false,
        },
        503
      );
    }

    return jsonResponse(data);
  } catch (err) {
    console.error('catalog-search error:', err);
    return jsonResponse({ error: 'Unexpected catalog search error', total: 0, items: [] }, 502);
  }
});
