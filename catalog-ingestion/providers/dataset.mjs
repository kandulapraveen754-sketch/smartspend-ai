import fs from 'node:fs';
import readline from 'node:readline';
import { normalizeCatalogRecord } from '../types.mjs';

/**
 * Streaming CSV / JSON / JSONL Dataset Adapter.
 * Handles 100,000 -> 500,000+ rows with constant memory using readline streaming.
 * Supports licensed retail feeds, historical Kaggle/public datasets, or partner CSV/JSON files.
 */
function parseCsvLine(line) {
  const cols = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cols.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur);
  return cols;
}

function pick(obj, keys) {
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== '') {
      return String(obj[k]).trim();
    }
  }
  return '';
}

function mapRawRow(row, idx, { provider = 'dataset-import', dataSourceType = 'historical', defaultCategory = 'General Retail', defaultMerchant = 'Catalog Feed' }) {
  const title = pick(row, ['title', 'product_name', 'name', 'Title', 'Product Name']);
  const brand = pick(row, ['brand', 'manufacturer', 'Brand']);
  const categoryRaw = pick(row, ['category_name', 'category', 'product_category_tree', 'Category']);
  const category_name = categoryRaw
    ? categoryRaw.replace(/^\[?"?|"\]?$/g, '').split('>>')[0].split('>')[0].trim() || defaultCategory
    : defaultCategory;

  const model = pick(row, ['model', 'model_number', 'Model']);
  const variant = pick(row, ['variant', 'color', 'colour', 'size', 'storage', 'capacity', 'Variant']);
  const price = pick(row, ['price_amount', 'discounted_price', 'sale_price', 'price', 'retail_price', 'Price']);
  const origPrice = pick(row, ['original_price', 'retail_price', 'mrp', 'MRP']);
  const merchant = pick(row, ['merchant', 'store', 'marketplace', 'seller', 'Merchant']) || defaultMerchant;
  const url = pick(row, ['product_url', 'url', 'link', 'URL']);
  const sku = pick(row, ['sku', 'uniq_id', 'asin', 'pid', 'external_product_id', 'id', 'ID']) || `row-${idx}`;
  const rating = pick(row, ['rating', 'product_rating', 'overall_rating', 'Rating']);
  const reviewCount = pick(row, ['review_count', 'reviews', 'rating_count']);
  const availability = pick(row, ['availability', 'stock_status']) || 'unknown';
  const currency = pick(row, ['currency']) || 'INR';

  let specifications = {};
  if (row.specifications && typeof row.specifications === 'object') {
    specifications = row.specifications;
  } else if (typeof row.specifications === 'string' && row.specifications.trim().startsWith('{')) {
    try {
      specifications = JSON.parse(row.specifications);
    } catch {
      specifications = {};
    }
  }

  return normalizeCatalogRecord({
    provider,
    external_product_id: sku,
    title,
    brand: brand || null,
    category_name,
    model: model || null,
    variant: variant || null,
    specifications,
    merchant,
    price_amount: price,
    original_price: origPrice,
    currency,
    product_url: url || null,
    availability,
    in_stock: !availability.toLowerCase().includes('out of stock'),
    rating: rating || null,
    review_count: reviewCount || null,
    data_source_type: dataSourceType,
  });
}

export const datasetProvider = {
  id: 'dataset-import',
  displayName: 'Licensed CSV / JSON / JSONL Dataset Feed',
  dataSourceType: 'historical',

  isConfigured() {
    return true;
  },

  async *fetchProducts({
    filePath,
    batchSize = 250,
    maxRecords = 500000,
    startLine = 0,
    dataSourceType = 'historical',
    defaultCategory = 'General Retail',
    defaultMerchant = 'Catalog Feed',
    provider = 'dataset-import',
  }) {
    if (!filePath || !fs.existsSync(filePath)) {
      throw new Error(`Dataset file not found: ${filePath || '(missing --file path)'}`);
    }

    const lower = filePath.toLowerCase();
    const mapOpts = { provider, dataSourceType, defaultCategory, defaultMerchant };

    if (lower.endsWith('.json')) {
      const content = fs.readFileSync(filePath, 'utf8');
      const arr = JSON.parse(content);
      if (!Array.isArray(arr)) throw new Error('JSON dataset must contain a top-level array.');
      let batch = [];
      let emitted = 0;
      for (let i = startLine; i < arr.length && emitted < maxRecords; i++) {
        const rec = mapRawRow(arr[i], i + 1, mapOpts);
        if (rec) {
          batch.push(rec);
          emitted++;
        }
        if (batch.length >= batchSize) {
          yield { batch, nextCursor: String(i + 1) };
          batch = [];
        }
      }
      if (batch.length > 0) yield { batch, nextCursor: null };
      return;
    }

    const rl = readline.createInterface({
      input: fs.createReadStream(filePath, { encoding: 'utf8' }),
      crlfDelay: Infinity,
    });

    let headers = null;
    let lineIdx = 0;
    let emitted = 0;
    let batch = [];
    const isJsonl = lower.endsWith('.jsonl') || lower.endsWith('.ndjson');

    for await (const rawLine of rl) {
      const line = rawLine.trim();
      if (!line) {
        lineIdx++;
        continue;
      }

      if (!isJsonl && headers === null) {
        headers = parseCsvLine(line).map((h) => h.trim());
        lineIdx++;
        continue;
      }

      if (lineIdx < startLine) {
        lineIdx++;
        continue;
      }

      let rowObj = null;
      if (isJsonl) {
        try {
          rowObj = JSON.parse(line);
        } catch {
          lineIdx++;
          continue;
        }
      } else {
        const values = parseCsvLine(line);
        rowObj = {};
        for (let c = 0; c < headers.length; c++) {
          rowObj[headers[c]] = values[c] ?? '';
        }
      }

      const rec = mapRawRow(rowObj, lineIdx, mapOpts);
      lineIdx++;

      if (rec) {
        batch.push(rec);
        emitted++;
      }

      if (batch.length >= batchSize) {
        yield { batch, nextCursor: String(lineIdx) };
        batch = [];
      }

      if (emitted >= maxRecords) {
        break;
      }
    }

    if (batch.length > 0) {
      yield { batch, nextCursor: emitted >= maxRecords ? String(lineIdx) : null };
    }
  },
};
