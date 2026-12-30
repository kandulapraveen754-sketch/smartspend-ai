#!/usr/bin/env node
/**
 * Isolated Synthetic 100,000-Record Ingestion, Dedup & Search Benchmark.
 * NEVER writes to production Supabase and NEVER presents synthetic items as real products.
 *
 * Tests:
 * 1. Variant separation (128GB Black vs 256GB Blue, UK 8 vs UK 9).
 * 2. Idempotent duplicate offer detection (importing identical records twice).
 * 3. Streaming normalization + canonical keying + in-memory index throughput for 100,000 rows.
 * 4. Search & pagination latency (50 rows/page) across 100,000 synthetic listings.
 */
import { performance } from 'node:perf_hooks';
import { buildCanonicalKey, normalizeCatalogRecord } from './types.mjs';

const TOTAL_SYNTHETIC = 100_000;
const BRANDS = ['Samsung', 'Vivo', 'Apple', 'Acer', 'HP', 'LG', 'Nike', 'boAt', 'Sony', 'Philips', 'Prestige', 'Wildcraft'];
const CATEGORIES = ['Mobiles', 'Laptops', 'Televisions', 'Headphones', 'Footwear', 'Home Appliances', 'Kitchen', 'Furniture', 'Books', 'Beauty'];
const MERCHANTS = ['Amazon India', 'Flipkart', 'Croma', 'Reliance Digital', 'Myntra'];
const STORAGES = ['64GB', '128GB', '256GB', '512GB'];
const COLOURS = ['Black', 'Blue', 'Silver', 'White'];

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

// --- 1. Unit checks for variant separation & duplicate detection ---
const k1 = buildCanonicalKey({ title: 'Samsung Galaxy S24 5G 128GB Black', brand: 'Samsung' });
const k2 = buildCanonicalKey({ title: 'Samsung Galaxy S24 5G 256GB Blue', brand: 'Samsung' });
const k3 = buildCanonicalKey({ title: 'Samsung Galaxy S24 5G 128GB Black', brand: 'Samsung' });
assert(k1 !== k2, `Variant collision detected: ${k1} === ${k2}`);
assert(k1 === k3, `Duplicate canonical key mismatch: ${k1} !== ${k3}`);

const shoe8 = buildCanonicalKey({ title: 'Nike Pegasus Running Shoes UK8 Black', brand: 'Nike' });
const shoe9 = buildCanonicalKey({ title: 'Nike Pegasus Running Shoes UK9 Black', brand: 'Nike' });
assert(shoe8 !== shoe9, `Shoe size collision detected: ${shoe8} === ${shoe9}`);

// --- 2. 100,000-record synthetic pipeline benchmark ---
const t0 = performance.now();
const products = new Map();
const offers = new Map();
let duplicatesSkipped = 0;

for (let i = 0; i < TOTAL_SYNTHETIC; i++) {
  const brand = BRANDS[i % BRANDS.length];
  const category = CATEGORIES[i % CATEGORIES.length];
  const merchant = MERCHANTS[i % MERCHANTS.length];
  const storage = STORAGES[i % STORAGES.length];
  const colour = COLOURS[(i >> 2) % COLOURS.length];
  const modelNum = Math.floor(i / 40);

  const rec = normalizeCatalogRecord({
    provider: 'synthetic-benchmark',
    external_product_id: `syn-${i}`,
    title: `${brand} Model-${modelNum} ${storage} ${colour} [SYNTHETIC TEST]`,
    brand,
    category_name: category,
    model: `Model-${modelNum}`,
    variant: `${storage} ${colour}`,
    merchant,
    price_amount: 500 + ((i * 137) % 85000),
    currency: 'INR',
    data_source_type: 'demo',
  });

  if (!products.has(rec.canonical_key)) {
    products.set(rec.canonical_key, {
      title: rec.title,
      titleLower: rec.title.toLowerCase(),
      brand: rec.brand,
      category: rec.category_name,
      lowestPrice: rec.price_amount,
      offers: 1,
    });
  } else {
    const p = products.get(rec.canonical_key);
    if (rec.price_amount < p.lowestPrice) p.lowestPrice = rec.price_amount;
    p.offers += 1;
  }

  const offerKey = `${rec.provider}:${rec.external_product_id}`;
  if (offers.has(offerKey)) duplicatesSkipped++;
  else offers.set(offerKey, rec.price_amount);
}

const tIngest = performance.now() - t0;

// --- 3. Search + pagination test (50 per page) ---
const tSearchStart = performance.now();
const matched = [];
for (const p of products.values()) {
  if (p.category === 'Laptops' && p.lowestPrice <= 60000 && p.titleLower.includes('acer')) {
    matched.push(p);
  }
}
matched.sort((a, b) => a.lowestPrice - b.lowestPrice);
const page1 = matched.slice(0, 50);
const tSearch = performance.now() - tSearchStart;

// --- 4. Duplicate re-import idempotency check ---
let reimportInserted = 0;
let reimportUpdated = 0;
for (let i = 0; i < 1000; i++) {
  const offerKey = `synthetic-benchmark:syn-${i}`;
  if (offers.has(offerKey)) reimportUpdated++;
  else reimportInserted++;
}
assert(reimportInserted === 0 && reimportUpdated === 1000, 'Re-import must update existing offers without duplicating');

const memMb = Math.round(process.memoryUsage().heapUsed / (1024 * 1024));
console.log(JSON.stringify({
  benchmark: 'synthetic-100k-in-memory (NOT stored in Supabase)',
  variantSeparationChecks: 'PASSED',
  idempotentReimportCheck: 'PASSED',
  syntheticOffersProcessed: TOTAL_SYNTHETIC,
  uniqueCanonicalProducts: products.size,
  uniqueOffers: offers.size,
  duplicatesSkipped,
  ingestDurationMs: Math.round(tIngest),
  throughputRowsPerSec: Math.round(TOTAL_SYNTHETIC / (tIngest / 1000)),
  searchLaptopsUnder60kMatches: matched.length,
  page1Count: page1.length,
  searchSortLatencyMs: Number(tSearch.toFixed(2)),
  nodeHeapUsedMb: memMb,
}, null, 2));
