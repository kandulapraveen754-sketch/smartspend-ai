-- SmartSpend AI - Migration 004: Scalable Universal Product Catalog (100k -> 500k+ ready)
-- Pure ASCII SQL. Incremental migration: does NOT modify or delete existing ss_* tables.
-- Security: Public read-only access to catalog tables via RLS; writes restricted to service_role only.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================================================
-- 1. Hierarchical Categories
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.catalog_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  parent_id uuid REFERENCES public.catalog_categories(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_catalog_categories_parent_id
  ON public.catalog_categories (parent_id);

-- ============================================================================
-- 2. Canonical Products (Distinct by brand + model + variant/capacity/size/color)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.catalog_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  canonical_key text NOT NULL UNIQUE,
  title text NOT NULL,
  normalized_title text NOT NULL,
  brand text,
  category_id uuid REFERENCES public.catalog_categories(id) ON DELETE SET NULL,
  category_name text,
  model text,
  variant text,
  specifications jsonb NOT NULL DEFAULT '{}'::jsonb,
  lowest_price numeric(12, 2),
  highest_price numeric(12, 2),
  offer_count integer NOT NULL DEFAULT 0,
  primary_source_type text NOT NULL DEFAULT 'synced'
    CHECK (primary_source_type IN ('live', 'synced', 'historical', 'demo')),
  last_offer_sync_at timestamptz,
  search_document tsvector,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.catalog_products_update_search_doc()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.normalized_title := lower(regexp_replace(coalesce(NEW.title, ''), '\s+', ' ', 'g'));
  NEW.search_document :=
    setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(NEW.brand, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(NEW.model, '') || ' ' || coalesce(NEW.variant, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(NEW.category_name, '')), 'C');
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_catalog_products_search_doc ON public.catalog_products;
CREATE TRIGGER trg_catalog_products_search_doc
  BEFORE INSERT OR UPDATE OF title, brand, model, variant, category_name
  ON public.catalog_products
  FOR EACH ROW
  EXECUTE FUNCTION public.catalog_products_update_search_doc();

-- High-scale indexes for 100k -> 500k+ listings
CREATE INDEX IF NOT EXISTS idx_catalog_products_search_gin
  ON public.catalog_products USING gin (search_document);

CREATE INDEX IF NOT EXISTS idx_catalog_products_norm_title_trgm
  ON public.catalog_products USING gin (normalized_title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_catalog_products_brand_trgm
  ON public.catalog_products USING gin (brand gin_trgm_ops)
  WHERE brand IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_catalog_products_cat_price_id
  ON public.catalog_products (category_id, lowest_price ASC NULLS LAST, id ASC);

CREATE INDEX IF NOT EXISTS idx_catalog_products_brand_price
  ON public.catalog_products (lower(brand), lowest_price ASC NULLS LAST, id ASC)
  WHERE brand IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_catalog_products_price_id
  ON public.catalog_products (lowest_price ASC NULLS LAST, id ASC);

CREATE INDEX IF NOT EXISTS idx_catalog_products_price_desc_id
  ON public.catalog_products (lowest_price DESC NULLS LAST, id DESC);

CREATE INDEX IF NOT EXISTS idx_catalog_products_created_id
  ON public.catalog_products (created_at DESC, id DESC);

-- ============================================================================
-- 3. Marketplace Offers (Separated from canonical products for comparison)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.product_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.catalog_products(id) ON DELETE CASCADE,
  provider text NOT NULL,
  external_product_id text NOT NULL,
  merchant text NOT NULL,
  price_amount numeric(12, 2) NOT NULL CHECK (price_amount > 0),
  original_price numeric(12, 2),
  currency text NOT NULL DEFAULT 'INR',
  product_url text,
  availability text NOT NULL DEFAULT 'unknown',
  in_stock boolean NOT NULL DEFAULT true,
  rating numeric(3, 2),
  review_count integer,
  price_observed_at timestamptz NOT NULL DEFAULT now(),
  last_synced_at timestamptz NOT NULL DEFAULT now(),
  data_source_type text NOT NULL DEFAULT 'synced'
    CHECK (data_source_type IN ('live', 'synced', 'historical', 'demo')),
  CONSTRAINT uq_product_offers_provider_ext_id UNIQUE (provider, external_product_id)
);

CREATE INDEX IF NOT EXISTS idx_product_offers_product_price
  ON public.product_offers (product_id, price_amount ASC);

CREATE INDEX IF NOT EXISTS idx_product_offers_merchant_price
  ON public.product_offers (lower(merchant), price_amount ASC);

CREATE INDEX IF NOT EXISTS idx_product_offers_provider_synced
  ON public.product_offers (provider, last_synced_at DESC);

CREATE INDEX IF NOT EXISTS idx_product_offers_source_type
  ON public.product_offers (data_source_type);

-- ============================================================================
-- 4. Resumable Catalog Import Jobs (Server-side / service_role only)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.catalog_import_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  category text,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'running', 'completed', 'failed', 'paused')),
  records_processed integer NOT NULL DEFAULT 0,
  records_inserted integer NOT NULL DEFAULT 0,
  records_updated integer NOT NULL DEFAULT 0,
  records_failed integer NOT NULL DEFAULT 0,
  continuation_cursor text,
  started_at timestamptz,
  completed_at timestamptz,
  error_message text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_catalog_import_jobs_provider_status
  ON public.catalog_import_jobs (provider, status, created_at DESC);

-- ============================================================================
-- 5. Row Level Security (Public read catalog; writes strictly service_role)
-- ============================================================================
ALTER TABLE public.catalog_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_import_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS catalog_categories_public_read ON public.catalog_categories;
CREATE POLICY catalog_categories_public_read
  ON public.catalog_categories FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS catalog_products_public_read ON public.catalog_products;
CREATE POLICY catalog_products_public_read
  ON public.catalog_products FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS product_offers_public_read ON public.product_offers;
CREATE POLICY product_offers_public_read
  ON public.product_offers FOR SELECT
  TO anon, authenticated
  USING (true);

-- Explicitly grant SELECT only to anon/authenticated; revoke writes.
GRANT SELECT ON public.catalog_categories, public.catalog_products, public.product_offers
  TO anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.catalog_categories, public.catalog_products, public.product_offers
  FROM anon, authenticated;
REVOKE ALL ON public.catalog_import_jobs FROM anon, authenticated;

-- ============================================================================
-- 6. Server-Side Bulk Idempotent Upsert RPC (service_role ONLY)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.upsert_catalog_batch(p_items jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item jsonb;
  v_cat_id uuid;
  v_cat_name text;
  v_cat_slug text;
  v_prod_id uuid;
  v_prod_inserted boolean;
  v_offer_exists boolean;
  v_inserted int := 0;
  v_updated int := 0;
  v_failed int := 0;
  v_touched uuid[] := ARRAY[]::uuid[];
  v_price numeric(12, 2);
BEGIN
  IF jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'p_items must be a JSON array';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    BEGIN
      v_price := NULLIF(v_item->>'price_amount', '')::numeric(12, 2);
      IF v_price IS NULL OR v_price <= 0 OR coalesce(trim(v_item->>'title'), '') = '' OR coalesce(trim(v_item->>'canonical_key'), '') = '' THEN
        v_failed := v_failed + 1;
        CONTINUE;
      END IF;

      -- Category upsert (optional)
      v_cat_id := NULL;
      v_cat_name := NULLIF(trim(v_item->>'category_name'), '');
      IF v_cat_name IS NOT NULL THEN
        v_cat_slug := trim(both '-' from regexp_replace(lower(v_cat_name), '[^a-z0-9]+', '-', 'g'));
        IF v_cat_slug = '' THEN
          v_cat_slug := 'general';
        END IF;
        INSERT INTO public.catalog_categories (name, slug)
        VALUES (v_cat_name, v_cat_slug)
        ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
        RETURNING id INTO v_cat_id;
      END IF;

      -- Canonical product upsert
      INSERT INTO public.catalog_products (
        canonical_key,
        title,
        normalized_title,
        brand,
        category_id,
        category_name,
        model,
        variant,
        specifications,
        primary_source_type
      )
      VALUES (
        trim(v_item->>'canonical_key'),
        trim(v_item->>'title'),
        lower(trim(v_item->>'title')),
        NULLIF(trim(v_item->>'brand'), ''),
        v_cat_id,
        v_cat_name,
        NULLIF(trim(v_item->>'model'), ''),
        NULLIF(trim(v_item->>'variant'), ''),
        coalesce(v_item->'specifications', '{}'::jsonb),
        coalesce(NULLIF(v_item->>'data_source_type', ''), 'synced')
      )
      ON CONFLICT (canonical_key) DO UPDATE SET
        title = CASE WHEN length(EXCLUDED.title) > length(catalog_products.title) THEN EXCLUDED.title ELSE catalog_products.title END,
        brand = COALESCE(catalog_products.brand, EXCLUDED.brand),
        category_id = COALESCE(catalog_products.category_id, EXCLUDED.category_id),
        category_name = COALESCE(catalog_products.category_name, EXCLUDED.category_name),
        model = COALESCE(catalog_products.model, EXCLUDED.model),
        variant = COALESCE(catalog_products.variant, EXCLUDED.variant),
        specifications = catalog_products.specifications || EXCLUDED.specifications,
        updated_at = now()
      RETURNING id, (xmax = 0) INTO v_prod_id, v_prod_inserted;

      -- Offer upsert (unique by provider + external_product_id)
      SELECT EXISTS (
        SELECT 1 FROM public.product_offers
        WHERE provider = trim(v_item->>'provider')
          AND external_product_id = trim(v_item->>'external_product_id')
      ) INTO v_offer_exists;

      INSERT INTO public.product_offers (
        product_id,
        provider,
        external_product_id,
        merchant,
        price_amount,
        original_price,
        currency,
        product_url,
        availability,
        in_stock,
        rating,
        review_count,
        price_observed_at,
        last_synced_at,
        data_source_type
      )
      VALUES (
        v_prod_id,
        trim(v_item->>'provider'),
        trim(v_item->>'external_product_id'),
        coalesce(NULLIF(trim(v_item->>'merchant'), ''), 'Unknown Merchant'),
        v_price,
        NULLIF(v_item->>'original_price', '')::numeric(12, 2),
        coalesce(NULLIF(trim(v_item->>'currency'), ''), 'INR'),
        NULLIF(trim(v_item->>'product_url'), ''),
        coalesce(NULLIF(trim(v_item->>'availability'), ''), 'unknown'),
        coalesce((v_item->>'in_stock')::boolean, true),
        NULLIF(v_item->>'rating', '')::numeric(3, 2),
        NULLIF(v_item->>'review_count', '')::integer,
        coalesce(NULLIF(v_item->>'price_observed_at', '')::timestamptz, now()),
        now(),
        coalesce(NULLIF(v_item->>'data_source_type', ''), 'synced')
      )
      ON CONFLICT (provider, external_product_id) DO UPDATE SET
        product_id = EXCLUDED.product_id,
        merchant = EXCLUDED.merchant,
        price_amount = EXCLUDED.price_amount,
        original_price = EXCLUDED.original_price,
        currency = EXCLUDED.currency,
        product_url = COALESCE(EXCLUDED.product_url, product_offers.product_url),
        availability = EXCLUDED.availability,
        in_stock = EXCLUDED.in_stock,
        rating = COALESCE(EXCLUDED.rating, product_offers.rating),
        review_count = COALESCE(EXCLUDED.review_count, product_offers.review_count),
        price_observed_at = EXCLUDED.price_observed_at,
        last_synced_at = now(),
        data_source_type = EXCLUDED.data_source_type;

      IF v_prod_inserted OR NOT v_offer_exists THEN
        v_inserted := v_inserted + 1;
      ELSE
        v_updated := v_updated + 1;
      END IF;

      v_touched := array_append(v_touched, v_prod_id);
    EXCEPTION WHEN OTHERS THEN
      v_failed := v_failed + 1;
    END;
  END LOOP;

  -- Recompute denormalized price summary once for touched products
  IF array_length(v_touched, 1) IS NOT NULL THEN
    WITH stats AS (
      SELECT
        o.product_id,
        MIN(o.price_amount) AS min_price,
        MAX(o.price_amount) AS max_price,
        COUNT(*)::integer AS cnt,
        MAX(o.last_synced_at) AS synced_at,
        CASE
          WHEN bool_or(o.data_source_type = 'live') THEN 'live'
          WHEN bool_or(o.data_source_type = 'synced') THEN 'synced'
          WHEN bool_or(o.data_source_type = 'historical') THEN 'historical'
          ELSE 'demo'
        END AS src_type
      FROM public.product_offers o
      WHERE o.product_id = ANY (SELECT DISTINCT unnest(v_touched))
      GROUP BY o.product_id
    )
    UPDATE public.catalog_products p
    SET
      lowest_price = s.min_price,
      highest_price = s.max_price,
      offer_count = s.cnt,
      last_offer_sync_at = s.synced_at,
      primary_source_type = s.src_type,
      updated_at = now()
    FROM stats s
    WHERE p.id = s.product_id;
  END IF;

  RETURN jsonb_build_object(
    'inserted', v_inserted,
    'updated', v_updated,
    'failed', v_failed
  );
END;
$$;

-- Restrict bulk upsert strictly to service_role
REVOKE ALL ON FUNCTION public.upsert_catalog_batch(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_catalog_batch(jsonb) TO service_role;

-- ============================================================================
-- 7. Public Indexed Catalog Search RPC (Full-text + Trigram + Cursor Pagination)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.search_catalog_products(
  p_query text DEFAULT NULL,
  p_category_slug text DEFAULT NULL,
  p_brand text DEFAULT NULL,
  p_merchant text DEFAULT NULL,
  p_min_price numeric DEFAULT NULL,
  p_max_price numeric DEFAULT NULL,
  p_source_types text[] DEFAULT NULL,
  p_sort text DEFAULT 'relevance',
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0,
  p_cursor_price numeric DEFAULT NULL,
  p_cursor_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_limit integer := GREATEST(1, LEAST(100, coalesce(p_limit, 50)));
  v_offset integer := GREATEST(0, coalesce(p_offset, 0));
  v_q text := NULLIF(trim(coalesce(p_query, '')), '');
  v_tsq tsquery := NULL;
  v_total bigint := 0;
  v_items jsonb := '[]'::jsonb;
  v_next_cursor_price numeric := NULL;
  v_next_cursor_id uuid := NULL;
  v_has_more boolean := false;
BEGIN
  IF v_q IS NOT NULL THEN
    BEGIN
      v_tsq := websearch_to_tsquery('english', v_q);
    EXCEPTION WHEN OTHERS THEN
      v_tsq := NULL;
    END;
  END IF;

  WITH filtered AS (
    SELECT
      p.id,
      p.canonical_key,
      p.title,
      p.brand,
      p.category_id,
      p.category_name,
      p.model,
      p.variant,
      p.specifications,
      p.lowest_price,
      p.highest_price,
      p.offer_count,
      p.primary_source_type,
      p.last_offer_sync_at,
      p.created_at,
      CASE
        WHEN v_q IS NULL THEN 0::real
        ELSE (
          coalesce(CASE WHEN v_tsq IS NOT NULL THEN ts_rank_cd(p.search_document, v_tsq) ELSE 0 END, 0) * 2.0
          + similarity(p.normalized_title, lower(v_q))
        )::real
      END AS rel_score
    FROM public.catalog_products p
    LEFT JOIN public.catalog_categories c ON c.id = p.category_id
    WHERE
      (v_q IS NULL OR (
        (v_tsq IS NOT NULL AND p.search_document @@ v_tsq)
        OR p.normalized_title % lower(v_q)
        OR p.normalized_title ILIKE '%' || lower(v_q) || '%'
        OR (p.brand IS NOT NULL AND lower(p.brand) LIKE '%' || lower(v_q) || '%')
      ))
      AND (p_category_slug IS NULL OR p_category_slug = '' OR p_category_slug = 'all'
           OR c.slug = lower(p_category_slug)
           OR lower(coalesce(p.category_name, '')) = lower(p_category_slug))
      AND (p_brand IS NULL OR p_brand = '' OR lower(p_brand) = 'all'
           OR lower(coalesce(p.brand, '')) = lower(p_brand))
      AND (p_min_price IS NULL OR p_min_price <= 0 OR p.lowest_price >= p_min_price)
      AND (p_max_price IS NULL OR p_max_price <= 0 OR p.lowest_price <= p_max_price)
      AND (p_source_types IS NULL OR array_length(p_source_types, 1) IS NULL
           OR p.primary_source_type = ANY (p_source_types))
      AND (p_merchant IS NULL OR p_merchant = '' OR lower(p_merchant) = 'all'
           OR EXISTS (
             SELECT 1 FROM public.product_offers om
             WHERE om.product_id = p.id AND lower(om.merchant) = lower(p_merchant)
           ))
  ),
  counted AS (
    SELECT count(*)::bigint AS total_count FROM filtered
  ),
  paged AS (
    SELECT f.*
    FROM filtered f
    WHERE
      CASE
        WHEN p_sort = 'price_asc' AND p_cursor_id IS NOT NULL AND p_cursor_price IS NOT NULL THEN
          (coalesce(f.lowest_price, 999999999) > p_cursor_price)
          OR (coalesce(f.lowest_price, 999999999) = p_cursor_price AND f.id > p_cursor_id)
        WHEN p_sort = 'price_desc' AND p_cursor_id IS NOT NULL AND p_cursor_price IS NOT NULL THEN
          (coalesce(f.lowest_price, -1) < p_cursor_price)
          OR (coalesce(f.lowest_price, -1) = p_cursor_price AND f.id < p_cursor_id)
        ELSE true
      END
    ORDER BY
      CASE WHEN p_sort = 'price_asc' THEN coalesce(f.lowest_price, 999999999) END ASC,
      CASE WHEN p_sort = 'price_asc' THEN f.id END ASC,
      CASE WHEN p_sort = 'price_desc' THEN coalesce(f.lowest_price, -1) END DESC,
      CASE WHEN p_sort = 'price_desc' THEN f.id END DESC,
      CASE WHEN p_sort = 'newest' THEN f.created_at END DESC,
      CASE WHEN p_sort = 'newest' THEN f.id END DESC,
      CASE WHEN p_sort NOT IN ('price_asc', 'price_desc', 'newest') THEN f.rel_score END DESC,
      f.offer_count DESC,
      f.id ASC
    LIMIT (v_limit + 1)
    OFFSET CASE
      WHEN p_sort IN ('price_asc', 'price_desc') AND p_cursor_id IS NOT NULL THEN 0
      ELSE v_offset
    END
  ),
  trimmed AS (
    SELECT *, row_number() OVER () AS rn FROM paged
  )
  SELECT
    (SELECT total_count FROM counted),
    coalesce((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', t.id,
          'canonical_key', t.canonical_key,
          'title', t.title,
          'brand', t.brand,
          'category', coalesce(t.category_name, 'General Retail'),
          'model', t.model,
          'variant', t.variant,
          'specifications', t.specifications,
          'lowest_price', t.lowest_price,
          'highest_price', t.highest_price,
          'offer_count', t.offer_count,
          'primary_source_type', t.primary_source_type,
          'last_offer_sync_at', t.last_offer_sync_at,
          'offers', coalesce((
            SELECT jsonb_agg(
              jsonb_build_object(
                'id', o.id,
                'provider', o.provider,
                'external_product_id', o.external_product_id,
                'merchant', o.merchant,
                'price_amount', o.price_amount,
                'original_price', o.original_price,
                'currency', o.currency,
                'product_url', o.product_url,
                'availability', o.availability,
                'in_stock', o.in_stock,
                'rating', o.rating,
                'review_count', o.review_count,
                'price_observed_at', o.price_observed_at,
                'last_synced_at', o.last_synced_at,
                'data_source_type', o.data_source_type
              ) ORDER BY o.price_amount ASC
            )
            FROM public.product_offers o
            WHERE o.product_id = t.id
          ), '[]'::jsonb)
        ) ORDER BY t.rn
      )
      FROM trimmed t WHERE t.rn <= v_limit
    ), '[]'::jsonb),
    EXISTS (SELECT 1 FROM trimmed WHERE rn > v_limit),
    (SELECT lowest_price FROM trimmed WHERE rn = v_limit),
    (SELECT id FROM trimmed WHERE rn = v_limit)
  INTO v_total, v_items, v_has_more, v_next_cursor_price, v_next_cursor_id;

  RETURN jsonb_build_object(
    'total', v_total,
    'limit', v_limit,
    'offset', v_offset,
    'hasMore', v_has_more,
    'nextCursor', CASE
      WHEN v_has_more AND v_next_cursor_id IS NOT NULL AND p_sort IN ('price_asc', 'price_desc')
        THEN jsonb_build_object('price', v_next_cursor_price, 'id', v_next_cursor_id)
      ELSE NULL
    END,
    'items', v_items
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.search_catalog_products(
  text, text, text, text, numeric, numeric, text[], text, integer, integer, numeric, uuid
) TO anon, authenticated;

-- ============================================================================
-- 8. Public Catalog Facets & Autocomplete Suggestions RPCs
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_catalog_facets()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'totalProducts', (SELECT count(*)::bigint FROM public.catalog_products),
    'totalOffers', (SELECT count(*)::bigint FROM public.product_offers),
    'categories', coalesce((
      SELECT jsonb_agg(row_to_json(cats))
      FROM (
        SELECT c.name, c.slug, count(p.id)::bigint AS count
        FROM public.catalog_categories c
        LEFT JOIN public.catalog_products p ON p.category_id = c.id
        GROUP BY c.id, c.name, c.slug
        ORDER BY count(p.id) DESC, c.name ASC
        LIMIT 60
      ) cats
    ), '[]'::jsonb),
    'brands', coalesce((
      SELECT jsonb_agg(row_to_json(brs))
      FROM (
        SELECT p.brand AS name, count(*)::bigint AS count
        FROM public.catalog_products p
        WHERE p.brand IS NOT NULL AND p.brand <> ''
        GROUP BY p.brand
        ORDER BY count(*) DESC, p.brand ASC
        LIMIT 60
      ) brs
    ), '[]'::jsonb),
    'merchants', coalesce((
      SELECT jsonb_agg(row_to_json(m))
      FROM (
        SELECT o.merchant AS name, count(*)::bigint AS count
        FROM public.product_offers o
        GROUP BY o.merchant
        ORDER BY count(*) DESC, o.merchant ASC
        LIMIT 30
      ) m
    ), '[]'::jsonb),
    'providers', coalesce((
      SELECT jsonb_agg(row_to_json(pr))
      FROM (
        SELECT o.provider AS name, o.data_source_type, count(*)::bigint AS count
        FROM public.product_offers o
        GROUP BY o.provider, o.data_source_type
        ORDER BY count(*) DESC
      ) pr
    ), '[]'::jsonb)
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_catalog_facets() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_catalog_suggestions(
  p_prefix text,
  p_limit integer DEFAULT 8
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT coalesce((
    SELECT jsonb_agg(row_to_json(s))
    FROM (
      SELECT DISTINCT ON (p.normalized_title)
        p.id,
        p.title,
        p.brand,
        coalesce(p.category_name, 'General Retail') AS category,
        p.lowest_price
      FROM public.catalog_products p
      WHERE
        trim(coalesce(p_prefix, '')) <> ''
        AND (
          p.normalized_title ILIKE '%' || lower(trim(p_prefix)) || '%'
          OR p.normalized_title % lower(trim(p_prefix))
        )
      ORDER BY p.normalized_title, similarity(p.normalized_title, lower(trim(p_prefix))) DESC
      LIMIT GREATEST(1, LEAST(20, coalesce(p_limit, 8)))
    ) s
  ), '[]'::jsonb);
$$;

GRANT EXECUTE ON FUNCTION public.get_catalog_suggestions(text, integer) TO anon, authenticated;
