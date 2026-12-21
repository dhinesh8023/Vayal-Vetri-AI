import { pool } from '../config/db.js';
import { recordSystemEvent } from './auditLogger.js';

const AGMARKNET_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';
const CACHE_TTL_MS = 15 * 60 * 1000;
const cache = new Map();

export async function fetchAgmarknetPrices({ state = 'Tamil Nadu', commodity = '', limit = 50 } = {}) {
  const apiKey = process.env.DATA_GOV_IN_API_KEY;
  if (!apiKey) {
    return {
      available: false,
      cached: false,
      reason: 'DATA_GOV_IN_API_KEY is not configured. Live government sync is disabled.',
      records: [],
    };
  }

  const cacheKey = `${state}:${commodity}:${limit}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return {
      available: true,
      cached: true,
      fetchedAt: cached.fetchedAt,
      records: cached.records,
    };
  }

  const params = new URLSearchParams({
    'api-key': apiKey,
    format: 'json',
    limit: String(limit),
  });
  if (state) params.set('filters[state]', state);
  if (commodity) params.set('filters[commodity]', commodity);

  try {
    const url = `https://api.data.gov.in/resource/${AGMARKNET_RESOURCE_ID}?${params.toString()}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`data.gov.in API responded with HTTP ${response.status}`);
    }
    const json = await response.json();
    const rawRecords = Array.isArray(json.records) ? json.records : [];
    const normalized = rawRecords.map((r) => ({
      cropName: r.commodity,
      marketName: r.market,
      district: r.district,
      state: r.state || state,
      minPrice: Number(r.min_price),
      maxPrice: Number(r.max_price),
      modalPrice: Number(r.modal_price),
      sourceDate: r.arrival_date,
      sourceName: 'AGMARKNET (data.gov.in)',
      dataType: 'delayed',
    }));

    const fetchedAt = new Date().toISOString();
    cache.set(cacheKey, { records: normalized, fetchedAt, expiresAt: Date.now() + CACHE_TTL_MS });
    return { available: true, cached: false, fetchedAt, records: normalized };
  } catch (err) {
    await recordSystemEvent({
      level: 'error',
      category: 'agmarknet_sync',
      message: 'Failed to fetch AGMARKNET data from data.gov.in',
      details: { error: err.message },
    });
    return {
      available: false,
      cached: false,
      reason: err.message,
      records: [],
    };
  }
}

export async function syncAgmarknetToDatabase(options = {}) {
  const fetchResult = await fetchAgmarknetPrices(options);
  if (!fetchResult.available) {
    return { ...fetchResult, insertedCount: 0, skippedCount: 0 };
  }

  let insertedCount = 0;
  let skippedCount = 0;
  const client = await pool.connect();

  try {
    const [cropsRes, marketsRes] = await Promise.all([
      client.query(`SELECT id, LOWER(name_en) AS name FROM crops`),
      client.query(`SELECT id, LOWER(name) AS name FROM markets`),
    ]);
    const cropMap = new Map(cropsRes.rows.map((r) => [r.name, r.id]));
    const marketMap = new Map(marketsRes.rows.map((r) => [r.name, r.id]));

    for (const r of fetchResult.records) {
      const cropId = cropMap.get(String(r.cropName || '').toLowerCase());
      const marketId = marketMap.get(String(r.marketName || '').toLowerCase());
      if (!cropId || !marketId || !Number.isFinite(r.modalPrice) || r.modalPrice <= 0) {
        skippedCount += 1;
        continue;
      }

      // Parse DD/MM/YYYY if returned by data.gov.in
      let isoDate = r.sourceDate;
      if (/^\d{2}\/\d{2}\/\d{4}$/.test(String(r.sourceDate))) {
        const [dd, mm, yyyy] = r.sourceDate.split('/');
        isoDate = `${yyyy}-${mm}-${dd}`;
      }

      const dup = await client.query(
        `SELECT id FROM market_prices WHERE crop_id = $1 AND market_id = $2 AND source_date = $3 LIMIT 1`,
        [cropId, marketId, isoDate]
      );
      if (dup.rows.length > 0) {
        skippedCount += 1;
        continue;
      }

      await client.query(
        `INSERT INTO market_prices
           (crop_id, market_id, min_price, max_price, modal_price, unit, source_name, source_date, data_type, is_verified, is_demo)
         VALUES ($1, $2, $3, $4, $5, 'quintal', $6, $7, 'delayed', TRUE, FALSE)`,
        [cropId, marketId, r.minPrice || r.modalPrice, r.maxPrice || r.modalPrice, r.modalPrice, r.sourceName, isoDate]
      );
      insertedCount += 1;
    }

    await recordSystemEvent({
      level: 'info',
      category: 'agmarknet_sync',
      message: `AGMARKNET sync completed: ${insertedCount} inserted, ${skippedCount} skipped.`,
    });

    return { ...fetchResult, insertedCount, skippedCount };
  } finally {
    client.release();
  }
}
