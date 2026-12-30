#!/usr/bin/env node
/**
 * SmartSpend AI — Catalog Ingestion Admin CLI (Server-side only)
 *
 * Never exposes service_role to browser code or prints secret values.
 *
 * Required env vars for writing to Supabase:
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * Provider-specific env vars:
 *   FLIPKART_AFFILIATE_ID, FLIPKART_AFFILIATE_TOKEN
 *   AMAZON_ACCESS_KEY, AMAZON_SECRET_KEY, AMAZON_PARTNER_TAG
 *   SERPAPI_API_KEY
 *
 * Commands:
 *   node catalog-ingestion/cli.mjs check-providers
 *   node catalog-ingestion/cli.mjs status
 *   node catalog-ingestion/cli.mjs failed-jobs
 *   node catalog-ingestion/cli.mjs import --provider dataset --file ./feed.csv --limit 1000
 *   node catalog-ingestion/cli.mjs import --provider flipkart --category mobiles --limit 10000
 *   node catalog-ingestion/cli.mjs import --provider serpapi --query "Samsung Galaxy" --limit 40
 *   node catalog-ingestion/cli.mjs resume --job-id <uuid>
 */
import { createClient } from '@supabase/supabase-js';
import { flipkartProvider } from './providers/flipkart.mjs';
import { amazonProvider } from './providers/amazon.mjs';
import { serpapiProvider } from './providers/serpapi.mjs';
import { datasetProvider } from './providers/dataset.mjs';
import { createMeilisearchAdapter } from './adapters/meilisearch.mjs';

const PROVIDERS = {
  flipkart: flipkartProvider,
  amazon: amazonProvider,
  serpapi: serpapiProvider,
  dataset: datasetProvider,
};

function parseArgs(argv) {
  const cmd = argv[0] || 'help';
  const opts = {};
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        opts[key] = true;
      } else {
        opts[key] = next;
        i++;
      }
    }
  }
  return { cmd, opts };
}

function getAdminClient() {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    throw new Error(
      'Missing SUPABASE_URL and/or SUPABASE_SERVICE_ROLE_KEY in server environment. Never place service_role in .env.local or frontend code.'
    );
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

async function cmdCheckProviders() {
  console.log('\nSmartSpend AI — Authorized Provider Configuration Check');
  console.log('=======================================================');
  for (const [key, p] of Object.entries(PROVIDERS)) {
    const ok = p.isConfigured();
    console.log(`- ${key.padEnd(10)} (${p.displayName}): ${ok ? 'CONFIGURED' : 'MISSING CREDENTIALS'}`);
    if (!ok && p.missingConfigMessage) {
      console.log(`             -> ${p.missingConfigMessage()}`);
    }
  }
  const meili = createMeilisearchAdapter();
  console.log(`- meilisearch: ${meili.enabled ? `ENABLED (${meili.host})` : 'OPTIONAL / OFF (using Supabase PostgreSQL)'}`);
  console.log('');
}

async function cmdStatus() {
  const sb = getAdminClient();
  const { data: facets, error } = await sb.rpc('get_catalog_facets');
  if (error) throw new Error(`get_catalog_facets failed: ${error.message}`);

  console.log('\nSmartSpend AI — Indexed Catalog Status');
  console.log('======================================');
  console.log(`Total indexed products: ${facets.totalProducts}`);
  console.log(`Total indexed offers:   ${facets.totalOffers}`);
  console.log('\nBy Provider:');
  if (!facets.providers?.length) console.log('  (none)');
  for (const p of facets.providers || []) {
    console.log(`  - ${p.name} [${p.data_source_type}]: ${p.count}`);
  }
  console.log('\nTop Categories:');
  if (!facets.categories?.length) console.log('  (none)');
  for (const c of (facets.categories || []).slice(0, 20)) {
    console.log(`  - ${c.name}: ${c.count}`);
  }
  console.log('');
}

async function cmdFailedJobs() {
  const sb = getAdminClient();
  const { data, error } = await sb
    .from('catalog_import_jobs')
    .select('id, provider, category, status, records_processed, records_failed, continuation_cursor, error_message, updated_at')
    .in('status', ['failed', 'paused'])
    .order('updated_at', { ascending: false })
    .limit(25);
  if (error) throw new Error(error.message);
  console.log(JSON.stringify(data || [], null, 2));
}

async function runImport({ providerKey, opts, resumeJob }) {
  const provider = PROVIDERS[providerKey];
  if (!provider) throw new Error(`Unknown provider "${providerKey}". Use: ${Object.keys(PROVIDERS).join(', ')}`);
  if (!provider.isConfigured()) throw new Error(provider.missingConfigMessage());

  const dryRun = Boolean(opts['dry-run']);
  const limit = Math.max(1, Number(opts.limit) || 1000);
  const batchSize = Math.min(500, Math.max(25, Number(opts['batch-size']) || 250));
  const category = opts.category ? String(opts.category) : null;
  const cursorStart = resumeJob?.continuation_cursor || (opts.cursor ? String(opts.cursor) : null);

  const sb = dryRun ? null : getAdminClient();
  let jobId = resumeJob?.id || null;
  let totals = {
    processed: resumeJob?.records_processed || 0,
    inserted: resumeJob?.records_inserted || 0,
    updated: resumeJob?.records_updated || 0,
    failed: resumeJob?.records_failed || 0,
  };

  if (sb && !jobId) {
    const { data: job, error: jobErr } = await sb
      .from('catalog_import_jobs')
      .insert({
        provider: provider.id,
        category: category || opts.query || opts.file || null,
        status: 'running',
        started_at: new Date().toISOString(),
        metadata: { limit, batchSize, file: opts.file || null, query: opts.query || null, sourceType: opts['source-type'] || provider.dataSourceType },
      })
      .select('id')
      .single();
    if (jobErr) throw new Error(`Could not create import job: ${jobErr.message}`);
    jobId = job.id;
  }

  let iterator;
  if (providerKey === 'dataset') {
    iterator = provider.fetchProducts({
      filePath: opts.file || resumeJob?.metadata?.file,
      batchSize,
      maxRecords: limit,
      startLine: Number(cursorStart) || 0,
      dataSourceType: opts['source-type'] || resumeJob?.metadata?.sourceType || 'historical',
      defaultCategory: category || 'General Retail',
      defaultMerchant: opts.merchant || 'Catalog Feed',
    });
  } else if (providerKey === 'flipkart') {
    const cats = await provider.discoverCategories();
    const target = category
      ? cats.find((c) => c.slug.toLowerCase().includes(category.toLowerCase()) || c.name.toLowerCase().includes(category.toLowerCase()))
      : cats[0];
    if (!target) throw new Error(`Flipkart category "${category}" not found. Available: ${cats.slice(0, 15).map((c) => c.slug).join(', ')}`);
    iterator = provider.fetchProducts({ categoryUrl: target.feedUrl, cursor: cursorStart, maxRecords: limit });
  } else if (providerKey === 'serpapi') {
    iterator = provider.fetchProducts({
      query: opts.query || resumeJob?.metadata?.query,
      category: category || 'General Retail',
      cursor: cursorStart,
      maxRecords: limit,
    });
  } else {
    iterator = provider.fetchProducts({ category, cursor: cursorStart, maxRecords: limit });
  }

  try {
    for await (const { batch, nextCursor } of iterator) {
      totals.processed += batch.length;

      if (dryRun) {
        console.log(`[dry-run] Validated batch of ${batch.length} records (total=${totals.processed}, nextCursor=${nextCursor || 'END'})`);
        continue;
      }

      const { data: rpcRes, error: rpcErr } = await sb.rpc('upsert_catalog_batch', { p_items: batch });
      if (rpcErr) throw new Error(`upsert_catalog_batch failed: ${rpcErr.message}`);

      totals.inserted += Number(rpcRes?.inserted || 0);
      totals.updated += Number(rpcRes?.updated || 0);
      totals.failed += Number(rpcRes?.failed || 0);

      await sb
        .from('catalog_import_jobs')
        .update({
          records_processed: totals.processed,
          records_inserted: totals.inserted,
          records_updated: totals.updated,
          records_failed: totals.failed,
          continuation_cursor: nextCursor,
          updated_at: new Date().toISOString(),
        })
        .eq('id', jobId);

      console.log(
        `[${providerKey}] processed=${totals.processed} inserted=${totals.inserted} updated=${totals.updated} failed=${totals.failed}`
      );
    }

    if (sb && jobId) {
      await sb
        .from('catalog_import_jobs')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
          continuation_cursor: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', jobId);
    }
    console.log(`\nImport complete: ${JSON.stringify(totals)}${jobId ? ` (jobId=${jobId})` : ''}`);
  } catch (err) {
    if (sb && jobId) {
      await sb
        .from('catalog_import_jobs')
        .update({
          status: 'failed',
          error_message: err.message,
          updated_at: new Date().toISOString(),
        })
        .eq('id', jobId);
    }
    throw err;
  }
}

async function main() {
  const { cmd, opts } = parseArgs(process.argv.slice(2));
  if (cmd === 'check-providers') {
    await cmdCheckProviders();
  } else if (cmd === 'status') {
    await cmdStatus();
  } else if (cmd === 'failed-jobs') {
    await cmdFailedJobs();
  } else if (cmd === 'import') {
    await runImport({ providerKey: String(opts.provider || ''), opts, resumeJob: null });
  } else if (cmd === 'resume') {
    const sb = getAdminClient();
    const jobId = String(opts['job-id'] || '');
    if (!jobId) throw new Error('Pass --job-id <uuid>');
    const { data: job, error } = await sb.from('catalog_import_jobs').select('*').eq('id', jobId).single();
    if (error || !job) throw new Error(`Import job not found: ${jobId}`);
    const providerKey = Object.entries(PROVIDERS).find(([, p]) => p.id === job.provider)?.[0];
    if (!providerKey) throw new Error(`Cannot map provider ${job.provider}`);
    await runImport({ providerKey, opts, resumeJob: job });
  } else {
    console.log('Usage: node catalog-ingestion/cli.mjs <check-providers|status|failed-jobs|import|resume> [options]');
  }
}

main().catch((err) => {
  console.error(`\n[catalog-cli ERROR] ${err.message}`);
  process.exit(1);
});
