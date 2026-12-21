import { Router } from 'express';
import { pool } from '../config/db.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { getRecentSystemLogs, recordSystemEvent } from '../services/auditLogger.js';
import { syncAgmarknetToDatabase } from '../services/agmarknetService.js';

const router = Router();
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

router.use(authenticateToken, authorizeRoles('admin'));

// 1. Overview + Users + Listings + AI Monitoring
router.get('/overview', async (_req, res) => {
  try {
    const [
      countsRes,
      usersRes,
      listingsRes,
      cropsRes,
      pricesRes,
      forecastsRes,
    ] = await Promise.all([
      pool.query(`
        SELECT
          (SELECT COUNT(*)::int FROM users WHERE role = 'farmer') AS total_farmers,
          (SELECT COUNT(*)::int FROM users WHERE role = 'buyer') AS total_buyers,
          (SELECT COUNT(*)::int FROM produce_listings) AS total_listings,
          (SELECT COUNT(*)::int FROM markets WHERE is_active = TRUE) AS total_markets,
          (SELECT COUNT(*)::int FROM market_prices) AS total_price_records,
          (SELECT MAX(source_date) FROM market_prices) AS latest_price_date
      `),
      pool.query(
        `SELECT u.id, u.role, u.mobile_number, u.email, u.is_verified, u.is_suspended, u.is_demo, u.created_at,
                COALESCE(fp.full_name, bp.business_name, 'Administrator') AS display_name,
                COALESCE(fp.district, bp.business_location, '—') AS location
         FROM users u
         LEFT JOIN farmer_profiles fp ON fp.user_id = u.id
         LEFT JOIN buyer_profiles bp ON bp.user_id = u.id
         ORDER BY u.created_at DESC
         LIMIT 100`
      ),
      pool.query(
        `SELECT pl.id, pl.farmer_id, c.name_en, pl.quantity, pl.unit, pl.expected_price,
                pl.district, pl.status, pl.is_reported, pl.report_reason, pl.moderation_status,
                pl.created_at, fp.full_name AS farmer_name
         FROM produce_listings pl
         JOIN crops c ON c.id = pl.crop_id
         LEFT JOIN farmer_profiles fp ON fp.user_id = pl.farmer_id
         ORDER BY pl.is_reported DESC, pl.created_at DESC
         LIMIT 100`
      ),
      pool.query(`SELECT id, name_en, name_ta, category, default_unit FROM crops ORDER BY name_en`),
      pool.query(
        `SELECT mp.id, c.name_en, m.name AS market_name, mp.min_price, mp.max_price, mp.modal_price,
                mp.unit, mp.source_name, mp.source_date, mp.is_verified, mp.is_demo
         FROM market_prices mp
         JOIN crops c ON c.id = mp.crop_id
         JOIN markets m ON m.id = mp.market_id
         ORDER BY mp.source_date DESC, mp.id DESC
         LIMIT 50`
      ),
      pool.query(
        `SELECT model_version, COUNT(*)::int AS forecast_count, MAX(created_at) AS last_run
         FROM price_forecasts
         GROUP BY model_version
         ORDER BY last_run DESC`
      ),
    ]);

    let aiServiceHealth = 'unreachable';
    try {
      const aiRes = await fetch(`${AI_SERVICE_URL}/health`);
      if (aiRes.ok) aiServiceHealth = 'online';
    } catch {
      aiServiceHealth = 'unreachable';
    }

    const systemLogs = await getRecentSystemLogs(25);
    const c = countsRes.rows[0];
    return res.json({
      stats: {
        totalFarmers: c.total_farmers,
        totalBuyers: c.total_buyers,
        totalListings: c.total_listings,
        totalMarkets: c.total_markets,
        totalPriceRecords: c.total_price_records,
        latestPriceDate: c.latest_price_date,
      },
      users: usersRes.rows,
      listings: listingsRes.rows,
      crops: cropsRes.rows,
      marketPrices: pricesRes.rows,
      systemLogs,
      aiMonitoring: {
        aiServiceHealth,
        models: forecastsRes.rows,
        supportedAlgorithms: ['SeasonalNaiveBaseline', 'RandomForestRegressor'],
        evaluationMetrics: ['MAE', 'RMSE (Chronological 80/20 Split)'],
      },
    });
  } catch {
    return res.status(500).json({ error: 'Failed to load admin overview.' });
  }
});

// 2. User Management
router.patch('/users/:id/suspend', async (req, res) => {
  const targetUserId = Number(req.params.id);
  const { suspend } = req.body;

  if (targetUserId === req.user.id) {
    return res.status(400).json({ error: 'Administrators cannot suspend their own account.' });
  }

  try {
    const result = await pool.query(
      `UPDATE users SET is_suspended = $1, updated_at = NOW()
       WHERE id = $2 AND role != 'admin'
       RETURNING id, is_suspended`,
      [Boolean(suspend), targetUserId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found or cannot suspend an administrator.' });
    }
    return res.json({
      message: result.rows[0].is_suspended ? 'Account suspended.' : 'Account reinstated.',
      user: result.rows[0],
    });
  } catch {
    return res.status(500).json({ error: 'Failed to update account suspension status.' });
  }
});

router.patch('/users/:id/verify', async (req, res) => {
  const targetUserId = Number(req.params.id);
  const { verified } = req.body;
  try {
    const result = await pool.query(
      `UPDATE users SET is_verified = $1, updated_at = NOW() WHERE id = $2 RETURNING id, is_verified`,
      [Boolean(verified), targetUserId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    return res.json({ message: 'User verification updated.', user: result.rows[0] });
  } catch {
    return res.status(500).json({ error: 'Failed to update user verification.' });
  }
});

// 3. Market Data Management (Import with invalid & duplicate detection)
router.post('/market-prices/import', async (req, res) => {
  const { records, sourceName = 'Admin Import', isDemo = false } = req.body;
  if (!Array.isArray(records) || records.length === 0) {
    return res.status(400).json({ error: 'An array of market price records is required.' });
  }

  const invalidRecords = [];
  const duplicateRecords = [];
  let insertedCount = 0;

  const client = await pool.connect();
  try {
    const [cropsRes, marketsRes] = await Promise.all([
      client.query(`SELECT id, LOWER(name_en) AS name FROM crops`),
      client.query(`SELECT id, LOWER(name) AS name, LOWER(district) AS district FROM markets`),
    ]);

    const cropMap = new Map(cropsRes.rows.map((r) => [r.name, r.id]));
    const marketMap = new Map(marketsRes.rows.map((r) => [r.name, r.id]));
    const seenKeys = new Set();

    for (let i = 0; i < records.length; i += 1) {
      const row = records[i];
      const cropId = row.cropId || cropMap.get(String(row.cropName || '').trim().toLowerCase());
      const marketId = row.marketId || marketMap.get(String(row.marketName || '').trim().toLowerCase());
      const minP = Number(row.minPrice);
      const maxP = Number(row.maxPrice);
      const modalP = Number(row.modalPrice);
      const sourceDate = row.sourceDate;

      if (
        !cropId ||
        !marketId ||
        !sourceDate ||
        !Number.isFinite(minP) ||
        !Number.isFinite(maxP) ||
        !Number.isFinite(modalP) ||
        minP <= 0 ||
        modalP <= 0 ||
        maxP < minP
      ) {
        invalidRecords.push({ rowIndex: i + 1, row, reason: 'Missing crop/market, invalid date, or invalid prices.' });
        continue;
      }

      const key = `${cropId}-${marketId}-${sourceDate}`;
      if (seenKeys.has(key)) {
        duplicateRecords.push({ rowIndex: i + 1, row, reason: 'Duplicate inside import batch.' });
        continue;
      }
      seenKeys.add(key);

      const existing = await client.query(
        `SELECT id FROM market_prices WHERE crop_id = $1 AND market_id = $2 AND source_date = $3 LIMIT 1`,
        [cropId, marketId, sourceDate]
      );
      if (existing.rows.length > 0) {
        duplicateRecords.push({ rowIndex: i + 1, row, reason: 'Already exists in database for this date.' });
        continue;
      }

      await client.query(
        `INSERT INTO market_prices (crop_id, market_id, min_price, max_price, modal_price, unit, source_name, source_date, data_type, is_verified, is_demo)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          cropId,
          marketId,
          minP,
          maxP,
          modalP,
          row.unit || 'quintal',
          row.sourceName || sourceName,
          sourceDate,
          isDemo ? 'demo' : 'manual',
          !isDemo,
          Boolean(isDemo),
        ]
      );
      insertedCount += 1;
    }

    await recordSystemEvent({
      level: 'info',
      category: 'market_import',
      message: `Admin imported ${insertedCount} market price records (${duplicateRecords.length} duplicates, ${invalidRecords.length} invalid).`,
    });

    return res.json({
      message: `Imported ${insertedCount} records.`,
      insertedCount,
      invalidRecords,
      duplicateRecords,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to import market price dataset.' });
  } finally {
    client.release();
  }
});

// 3b. Optional AGMARKNET (data.gov.in) Sync
router.post('/market-prices/sync-agmarknet', async (req, res) => {
  const { state = 'Tamil Nadu', commodity = '' } = req.body || {};
  const result = await syncAgmarknetToDatabase({ state, commodity });
  if (!result.available) {
    return res.status(503).json({
      error: result.reason,
      available: false,
    });
  }
  return res.json(result);
});

// 4. Crop Management
router.post('/crops', async (req, res) => {
  const { nameEn, nameTa, category, defaultUnit = 'quintal' } = req.body;
  if (!nameEn || !nameTa || !category) {
    return res.status(400).json({ error: 'English name, Tamil name, and category are required.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO crops (name_en, name_ta, category, default_unit)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [nameEn.trim(), nameTa.trim(), category.trim(), defaultUnit.trim()]
    );
    return res.status(201).json({ message: 'Crop added.', crop: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A crop with this English name already exists.' });
    }
    return res.status(500).json({ error: 'Failed to add crop.' });
  }
});

router.put('/crops/:id', async (req, res) => {
  const cropId = Number(req.params.id);
  const { nameEn, nameTa, category, defaultUnit } = req.body;
  if (!nameEn || !nameTa || !category) {
    return res.status(400).json({ error: 'English name, Tamil name, and category are required.' });
  }

  try {
    const result = await pool.query(
      `UPDATE crops
       SET name_en = $1, name_ta = $2, category = $3, default_unit = COALESCE($4, default_unit)
       WHERE id = $5
       RETURNING *`,
      [nameEn.trim(), nameTa.trim(), category.trim(), defaultUnit?.trim(), cropId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Crop not found.' });
    }
    return res.json({ message: 'Crop updated.', crop: result.rows[0] });
  } catch {
    return res.status(500).json({ error: 'Failed to update crop.' });
  }
});

// 5. Marketplace Moderation
router.patch('/listings/:id/moderate', async (req, res) => {
  const listingId = Number(req.params.id);
  const { moderationStatus } = req.body;

  if (!['active', 'flagged', 'removed'].includes(moderationStatus)) {
    return res.status(400).json({ error: 'Invalid moderation status.' });
  }

  try {
    const isReported = moderationStatus === 'active' ? false : true;
    const result = await pool.query(
      `UPDATE produce_listings
       SET moderation_status = $1, is_reported = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING id, moderation_status`,
      [moderationStatus, isReported, listingId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    return res.json({ message: `Listing marked as ${moderationStatus}.`, listing: result.rows[0] });
  } catch {
    return res.status(500).json({ error: 'Failed to moderate listing.' });
  }
});

export default router;
