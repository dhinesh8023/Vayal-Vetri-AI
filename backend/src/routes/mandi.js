import { Router } from 'express';
import { pool } from '../config/db.js';

const router = Router();

router.get('/crops', async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name_en, name_ta, category, default_unit FROM crops ORDER BY name_en`
    );
    return res.json({ crops: result.rows });
  } catch {
    return res.status(500).json({ error: 'Failed to load crops.' });
  }
});

router.get('/markets', async (req, res) => {
  const { state, district } = req.query;
  const conditions = ['is_active = TRUE'];
  const params = [];

  if (state) {
    params.push(state);
    conditions.push(`state = $${params.length}`);
  }
  if (district) {
    params.push(district);
    conditions.push(`district = $${params.length}`);
  }

  try {
    const result = await pool.query(
      `SELECT id, name, district, state, mandi_fee_percent
       FROM markets
       WHERE ${conditions.join(' AND ')}
       ORDER BY district, name`,
      params
    );
    return res.json({ markets: result.rows });
  } catch {
    return res.status(500).json({ error: 'Failed to load markets.' });
  }
});

router.get('/prices', async (req, res) => {
  const { cropId, state, district, marketId, startDate, endDate } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const offset = (page - 1) * limit;

  const conditions = ['1=1'];
  const params = [];

  if (cropId) {
    params.push(cropId);
    conditions.push(`mp.crop_id = $${params.length}`);
  }
  if (state) {
    params.push(state);
    conditions.push(`m.state = $${params.length}`);
  }
  if (district) {
    params.push(district);
    conditions.push(`m.district = $${params.length}`);
  }
  if (marketId) {
    params.push(marketId);
    conditions.push(`mp.market_id = $${params.length}`);
  }
  if (startDate) {
    params.push(startDate);
    conditions.push(`mp.source_date >= $${params.length}`);
  }
  if (endDate) {
    params.push(endDate);
    conditions.push(`mp.source_date <= $${params.length}`);
  }

  const whereClause = conditions.join(' AND ');

  try {
    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM market_prices mp
       JOIN markets m ON m.id = mp.market_id
       WHERE ${whereClause}`,
      params
    );
    const total = countRes.rows[0]?.total || 0;

    const queryParams = [...params, limit, offset];
    const result = await pool.query(
      `SELECT mp.id, mp.crop_id, c.name_en, c.name_ta,
              mp.market_id, m.name AS market_name, m.district, m.state,
              mp.min_price, mp.max_price, mp.modal_price, mp.unit,
              mp.source_name, mp.source_date, mp.data_type, mp.is_verified, mp.is_demo,
              ma.arrival_quantity
       FROM market_prices mp
       JOIN crops c ON c.id = mp.crop_id
       JOIN markets m ON m.id = mp.market_id
       LEFT JOIN market_arrivals ma
         ON ma.crop_id = mp.crop_id
         AND ma.market_id = mp.market_id
         AND ma.recorded_date = mp.source_date
       WHERE ${whereClause}
       ORDER BY mp.source_date DESC, mp.modal_price DESC
       LIMIT $${queryParams.length - 1} OFFSET $${queryParams.length}`,
      queryParams
    );
    return res.json({
      prices: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch {
    return res.status(500).json({ error: 'Failed to load market prices.' });
  }
});

router.get('/history', async (req, res) => {
  const { cropId, marketId, startDate, endDate } = req.query;
  const conditions = ['1=1'];
  const params = [];

  if (cropId) {
    params.push(cropId);
    conditions.push(`mp.crop_id = $${params.length}`);
  }
  if (marketId) {
    params.push(marketId);
    conditions.push(`mp.market_id = $${params.length}`);
  }
  if (startDate) {
    params.push(startDate);
    conditions.push(`mp.source_date >= $${params.length}`);
  }
  if (endDate) {
    params.push(endDate);
    conditions.push(`mp.source_date <= $${params.length}`);
  }

  try {
    const result = await pool.query(
      `SELECT mp.source_date, mp.min_price, mp.max_price, mp.modal_price,
              m.name AS market_name, c.name_en, c.name_ta, mp.is_demo
       FROM market_prices mp
       JOIN markets m ON m.id = mp.market_id
       JOIN crops c ON c.id = mp.crop_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY mp.source_date ASC
       LIMIT 90`,
      params
    );
    return res.json({ history: result.rows });
  } catch {
    return res.status(500).json({ error: 'Failed to load price history.' });
  }
});

export default router;
