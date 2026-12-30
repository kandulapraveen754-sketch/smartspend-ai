/**
 * Optional Meilisearch Adapter for 500,000+ deployment scaling.
 * Default SmartSpend AI search runs on Supabase PostgreSQL (FTS + pg_trgm + keyset pagination)
 * with ZERO paid extra services required. Configure MEILISEARCH_HOST & MEILISEARCH_API_KEY
 * only if you later deploy a self-hosted or managed Meilisearch instance.
 */
export function createMeilisearchAdapter() {
  const host = process.env.MEILISEARCH_HOST?.trim();
  const apiKey = process.env.MEILISEARCH_API_KEY?.trim();
  const indexName = process.env.MEILISEARCH_INDEX?.trim() || 'smartspend_catalog';

  if (!host) {
    return { enabled: false, reason: 'MEILISEARCH_HOST not configured — using Supabase PostgreSQL search.' };
  }

  return {
    enabled: true,
    host,
    indexName,
    async upsertDocuments(docs) {
      const res = await fetch(`${host}/indexes/${indexName}/documents?primaryKey=id`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
        },
        body: JSON.stringify(docs),
      });
      if (!res.ok) throw new Error(`Meilisearch upsert failed: HTTP ${res.status}`);
      return res.json();
    },
    async search(query, { limit = 50, offset = 0, filter, sort } = {}) {
      const res = await fetch(`${host}/indexes/${indexName}/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
        },
        body: JSON.stringify({ q: query, limit, offset, filter, sort }),
      });
      if (!res.ok) throw new Error(`Meilisearch search failed: HTTP ${res.status}`);
      return res.json();
    },
  };
}
